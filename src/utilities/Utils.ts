import { Block, system, Dimension, MolangVariableMap, Vector3, Player, CustomCommand, CustomCommandOrigin, CustomCommandParameter, CustomCommandParamType, CustomCommandResult, EntityStartSneakingAfterEvent} from "@minecraft/server";
import { Database } from "./DatabaseHandler.js";

// Combining: 1 << 1 | 1 << 2
// Checking: Permissions & 1 << 1
export const Bits = {
  untrust: 0 << 0, // NULL -- This was added for permission handler
  permissionTrust: 1 << 1,
  fullTrust: 1 << 2,
  containerTrust: 1 << 3,
  accessTrust: 1 << 4,
  allowExplosions: 1 << 5,
  adminClaim: 1 << 6
} as const;

export const particlePresets = {
  pumpkin: {
    top: "landlocker:pumpkin_top",
    bottom: "landlocker:pumpkin_top",
    side: "landlocker:pumpkin_side"
  },
  diamond_block: {
    top: "landlocker:diamond_block",
    bottom: "landlocker:diamond_block",
    side: "landlocker:diamond_block"
  },
  emerald_block: {
    top: "landlocker:emerald_block",
    bottom: "landlocker:emerald_block",
    side: "landlocker:emerald_block"
  },
  glowstone: {
    top: "landlocker:glowstone",
    bottom: "landlocker:glowstone",
    side: "landlocker:glowstone"
  },
  gold_block: {
    top: "landlocker:gold_block",
    bottom: "landlocker:gold_block",
    side: "landlocker:gold_block"
  },
  iron_block: {
    top: "landlocker:iron_block",
    bottom: "landlocker:iron_block",
    side: "landlocker:iron_block"
  },
  netherrack: {
    top: "landlocker:netherrack",
    bottom: "landlocker:netherrack",
    side: "landlocker:netherrack",
  },
  redstone_ore: {
    top: "landlocker:redstone_ore",
    bottom: "landlocker:redstone_ore",
    side: "landlocker:redstone_ore"
  },
  wool: {
    top: "landlocker:wool",
    bottom: "landlocker:wool",
    side: "landlocker:wool"
  }
} as const;

export const blockFaces = [
  { x: 0,  y: 1,  z: 0,  shade: 1.0, face: "top" }, // top
  { x: 0,  y: -1, z: 0,  shade: 0.5, face: "bottom" }, // bottom
  { x: 0,  y: 0,  z: -1, shade: 0.8, face: "side" }, // north
  { x: 0,  y: 0,  z: 1,  shade: 0.8, face: "side" }, // south
  { x: 1,  y: 0,  z: 0,  shade: 0.6, face: "side" }, // east
  { x: -1, y: 0,  z: 0,  shade: 0.6, face: "side" }  // west
] as const;

type BitType = keyof typeof Bits;
type ParticlePreset = keyof typeof particlePresets;

export interface CommandInformation {
  aliases?: string[];
  name: string;
  description: string;
  permissionLevel?: number;
  usage: {optional: boolean; name: string; type: CustomCommandParamType}[];
}


interface LandBounds {
  lx: number;
  lz: number;
  rx: number;
  rz: number;
}

export interface LandMember {
  name: string;
  id?: string;
  bits: number;
}

export interface LandSubdivision {
  bounds: LandBounds;
  bits: number;
  members: LandMember[];
}

export interface LandPlayerProperties {
  name: string;
  id: string;
  claimBlocks: {
    play: number;
    bonus: number;
  }
}

export interface LandInformation {
  owner?: {
    name: string;
    id: string;
  };
  id: string;
  world: string;
  bits: number;
  bounds: LandBounds;
  members: LandMember[];
  subdivisions: LandSubdivision[];
  version: string;
}

export interface LandLockerSettings {
  commands: {
    cooldown: number;
  }
  claims: {
    protectCreatures: boolean;
    enderPearlsRequireAccessTrust: boolean;
    initialBlocks: number;
    claimBlocksAccruedPerHour: number;
    accruedIdleThreshold: number;
    maxAccruedClaimBlocks: number;
    automaticNewPlayerClaimsRadius: number;
    minSize: number;
    minWide: number;
    investigationTool: string;
    modificationTool: string;
  }
  pvp: {
    combatTimeoutSeconds: number;
    allowCombatItemDrop: boolean;
    protectEmptyInventories: boolean;
    protectPlayersInLandClaims: {
      playerOwnedClaims: boolean;
      administrativeClaims: boolean;
    }
  }
}

export type CommandCallback<T extends unknown[] = unknown[]> = (
    origin: CustomCommandOrigin,
    ...args: T
) => CustomCommandResult;

export const commands: { customCommand: CustomCommand; callback: CommandCallback<any[]>}[] = [];

export class Utils {
  static registerCommand<T extends unknown[]>(
    commandInformation: CommandInformation,
    callback: CommandCallback<T>
  ): void { 

    // Parameters Handler
    let optionalParameters: CustomCommandParameter[] = [], mandatoryParameters: CustomCommandParameter[] = []
    commandInformation?.usage.forEach(parameter => {
      if(parameter.optional) {
        optionalParameters.push({
          name: parameter.name,
          type: parameter.type
        })
      } else {
        mandatoryParameters.push({
          name: parameter.name,
          type: parameter.type
        })
      }
    })
  
    // Aliases Handler
    commandInformation?.aliases?.forEach(alias => {
      commands.push({
        customCommand: {
          name: `landlocker:${alias}`,
          description: commandInformation?.description,
          permissionLevel: commandInformation?.permissionLevel || 0,
          cheatsRequired: false,
          optionalParameters: optionalParameters,
          mandatoryParameters: mandatoryParameters
        },
        callback: callback
      })
    })
    
    // Main Command Handler
    commands.push({
      customCommand: {
        name: `landlocker:${commandInformation?.name}`,
        description: commandInformation?.description,
        permissionLevel: commandInformation?.permissionLevel || 0,
        cheatsRequired: false,
        optionalParameters: optionalParameters,
        mandatoryParameters: mandatoryParameters
      },
      callback: callback
    })
  }

  static isLand(data: Block | Player): LandInformation | null {
    for(const land of Database.fetch("landlocker:claims", true) as LandInformation[] | null || []) {
      if (
        Math.round(data.location.x) >= land.bounds.lx &&
        Math.round(data.location.x) <= land.bounds.rx &&
        Math.round(data.location.z) >= land.bounds.lz &&
        Math.round(data.location.z) <= land.bounds.rz &&
        data.dimension.id === land.world
      ) return land;
    }
    return null;
  }

  static isSubLand(data: Block | Player): any | null {
    for(const land of Database.fetch("landlocker:claims", true) as LandInformation[] | null || []) {
      for(const sub of land.subdivisions) {
        if (
          Math.round(data.location.x) >= sub.bounds.lx &&
          Math.round(data.location.x) <= sub.bounds.rx &&
          Math.round(data.location.z) >= sub.bounds.lz &&
          Math.round(data.location.z) <= sub.bounds.rz &&
          data.dimension.id === land.world
        ) return {data: sub, parent: land.id};
      }
    }
    return null;
  }

  static isOverlappingLand(player: Player, bounds: LandBounds, landID?: string, subdivisionIndex?: number): LandInformation | LandSubdivision | null {
    bounds.lx = bounds.lx ? bounds.lx : player.location.x-5;
    bounds.rx = bounds.rx ? bounds.rx : player.location.x+5;
    bounds.lz = bounds.lz ? bounds.lz : player.location.z-5;
    bounds.rz = bounds.rz ? bounds.rz : player.location.z+5;

    const lands: LandInformation[] = Database.fetch("landlocker:claims", true);
    const land: LandInformation | undefined = lands.find((data: LandInformation) => landID !== data.id && data.bounds.lx <= bounds.rx && data.bounds.rx >= bounds.lx && data.bounds.lz <= bounds.rz && data.bounds.rz >= bounds.lz && data.world === player.dimension.id);
    const subdivision: LandSubdivision | undefined= land?.subdivisions.some((data: LandSubdivision, index: number) => index !== subdivisionIndex &&  data.bounds.lx <= bounds.rx && data.bounds.rx >= bounds.lx && data.bounds.lz <= bounds.rz && data.bounds.rz >= bounds.lz && land.world === player.dimension.id) as LandSubdivision | undefined;

    if(land) {
      if(subdivisionIndex && subdivision) 
        return subdivision;

      this.Visualization({land: land, primaryBorder: "redstone_ore", secondaryBorder: "netherrack"}, player.dimension);
      return land;
    } else {
      return null;
    }
  }

  static claimBlocks(player: Player, landId?: string): number {
    const playerStatus: LandPlayerProperties | undefined = (Database.fetch("landlocker:players", true) as LandPlayerProperties[]).find(data => data?.name.toLowerCase() === player.name.toLowerCase())
    const claimBlocks = playerStatus ? playerStatus.claimBlocks?.play + playerStatus?.claimBlocks?.bonus : 0;
    let claimedLandBlocks: number = 0;
    for(const land of (Database.fetch("landlocker:claims", true) as LandInformation[]).filter(data => data?.owner?.id === player.persistentId)) {
      if(!land.owner || land.id === landId) continue;
      claimedLandBlocks += (Math.abs(land.bounds.rx - land.bounds.lx) + 1) * (Math.abs(land.bounds.rz - land.bounds.lz) + 1)
    }
    return Math.floor(claimBlocks - claimedLandBlocks)
  }

  static changePermissions(land: LandInformation | LandSubdivision, targetName: string, type: BitType, persistentId: string | undefined): void {
    const existingMember = land.members.find(m => m.name === targetName);

    if(["all", "public", "everyone"].includes(targetName.toLowerCase())) {
      if(type == "permissionTrust") {
        land.bits |= Bits.permissionTrust;
      } else {
        land.bits &= ~(Bits.accessTrust | Bits.fullTrust | Bits.containerTrust);
        if(type != "untrust") land.bits |= Bits[type];
      }
    } else {
      if(existingMember) {
        if(type == "permissionTrust") {
          existingMember.bits |= Bits.permissionTrust;
        } else {
          existingMember.bits &= ~(Bits.accessTrust | Bits.fullTrust | Bits.containerTrust);

          type != "untrust"
            ? existingMember.bits |= Bits[type]
            : land.members = land?.members.filter(d => d.name !== existingMember.name);
        }
      } else {
        land?.members.push({
          name: targetName,
          id: persistentId,
          bits: Bits[type]
        })
      }
    }
  }

  static randomID() {
    let result: string;
    do {
      result = '';
      for (let i = 0; i < 20; i++) {
          result += Math.floor(Math.random() * 10);
      }
    } while (Database.fetch("landlocker:claims", true).some((d: LandInformation) => d.id === result));
    return result;
  }

  static Visualization(data: {land: LandInformation | LandSubdivision; primaryBorder: keyof typeof particlePresets; secondaryBorder: keyof typeof particlePresets}, dimension: Dimension): void {
    const corners = [];
    const cornerOffsets = [
      { dx: 0, dz: 0, block: particlePresets[data.primaryBorder] },
      { dx: 1, dz: 0, block: particlePresets[data.secondaryBorder] },
      { dx: 0, dz: 1, block: particlePresets[data.secondaryBorder] }
    ];

    const baseCorners = [
      { x: data.land.bounds.lx, z: data.land.bounds.rz },
      { x: data.land.bounds.lx, z: data.land.bounds.lz },
      { x: data.land.bounds.rx, z: data.land.bounds.lz },
      { x: data.land.bounds.rx, z: data.land.bounds.rz }
    ];
    
    // Responsible for setting up the corner part of the land
    for (const base of baseCorners) {
      for (const offset of cornerOffsets) {
        const x = base.x + offset.dx * (base.x === data.land.bounds.rx ? -1 : 1);
        const z = base.z + offset.dz * (base.z === data.land.bounds.rz ? -1 : 1);
        const y = dimension.getTopmostBlock({ x, z })?.y ?? 0;
    
        corners.push({ x, y, z, block: offset.block });
      }
    }
    
    // Responsible for in-between edit blocks
    for (let i = 0; i < baseCorners.length; i++) {
      const current = baseCorners[i];
      const next = baseCorners[(i + 1) % baseCorners.length];
    
      if (current.x === next.x) {
        const step = current.z < next.z ? 10 : -10;
        for (let z = current.z; step > 0 ? z <= next.z : z >= next.z; z += step) {
          const remaining = Math.abs(next.z - z);
          if (remaining >= 6) {
            if(z === current.z) continue
            const y = dimension.getTopmostBlock({ x: current.x, z })?.y ?? 0;
            corners.push({ x: current.x, y, z, block: particlePresets[data.secondaryBorder] });
          }
        }
      } else if (current.z === next.z) {
        const step = current.x < next.x ? 10 : -10;
        for (let x = current.x; step > 0 ? x <= next.x : x >= next.x; x += step) {
          const remaining = Math.abs(next.x - x);
          if (remaining >= 6) {
            if(x === current.x) continue
            const y = dimension.getTopmostBlock({ x, z: current.z })?.y ?? 0;
            corners.push({ x, y, z: current.z, block: particlePresets[data.secondaryBorder] });
          }
        }
      }
    }

    // Start rendering the particle blocks only for once
    for (const pos of corners) {
      for (const face of blockFaces) {
        const molang = new MolangVariableMap();
        molang.setFloat("variable.face_x", face.x);
        molang.setFloat("variable.face_y", face.y * -1);
        molang.setFloat("variable.face_z", face.z);
        molang.setFloat("variable.shade", face.shade);
        system.run(() => {
          try {
            dimension.spawnParticle(
              pos.block[face.face],
              {
                x: pos.x + 0.5 + face.x * 0.506,
                y: pos.y + 0.5 + face.y * 0.506,
                z: pos.z + 0.5 + face.z * 0.506
              },
              molang
            );
          } catch {}
        })
      }
    }
  }
}