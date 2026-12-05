import { system, CustomCommandParamType, Player, CustomCommandStatus } from "@minecraft/server";
import { LandInformation, LandLockerSettings, CommandInformation, Utils } from "../utilities/Utils.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { messages } from "../messages.js";

const commandInformation: CommandInformation = {
  name: "claim",
  description: "Creates a land claim centered at your current location.",
  aliases: [],
  usage:[
    {
      name: "radius",
      type: CustomCommandParamType.Integer,
      optional: true
    }
  ]
}

let cooldowns = new Map()
Utils.registerCommand<[radius?: number]>(commandInformation, (origin, radius) => {

  if(!origin.sourceEntity || !(origin.sourceEntity instanceof Player)) return {
    message: "This command can only be executed by a player.",
    status: CustomCommandStatus.Failure
  }

  const player: Player = origin.sourceEntity;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting");

  // Cooldown
  const cooldown: {tick: number} | undefined = cooldowns.get(player.id)
  if(cooldown && cooldown.tick >= system.currentTick) {
    return {
      message: messages.CommandCooldown.replaceAll("{0}", `${(cooldown.tick - system.currentTick) / 20}`),
      status: CustomCommandStatus.Failure
    }
  } else {
    cooldowns.set(player.id, {tick: system.currentTick + setting.commands["cooldown"]*20})
  }
  
  if(!radius) radius = setting.claims["automaticNewPlayerClaimsRadius"]

  const c: LandInformation | null = Utils.isLand(player);
  const isOwner: boolean = c?.owner?.name === player.name;
  const leftX: number = Math.round(player.location.x - radius);
  const rightX: number = Math.round(player.location.x + radius);
  const leftZ: number = Math.round(player.location.z - radius);
  const rightZ: number = Math.round(player.location.z + radius);
  const permutationClaimBlocks: number = Utils.claimBlocks(player) - (Math.abs(rightX - leftX) + 1) * (Math.abs(rightZ- leftZ) + 1)
  let l: LandInformation[] = Database.fetch("landlocker:claims", true);
  
  if(permutationClaimBlocks < 0) return {
      message: messages.CreateClaimInsufficientBlocks.replace("{0}", `${Math.abs(permutationClaimBlocks)}`),
      status: CustomCommandStatus.Failure
    }
  if(isOwner) return {
      message: messages.CreateClaimFailOverlap,
      status: CustomCommandStatus.Failure
    }
  if(Utils.isOverlappingLand(player, { lx: leftX, rx: rightX, lz: leftZ, rz: rightZ }, c?.id || undefined)) return {
      message: messages.CreateClaimFailOverlapShort,
      status: CustomCommandStatus.Failure
    }

  const data: LandInformation = {
    owner: {
      name: player.name,
      id: player.persistentId
    },
    id: Utils.randomID(),
    world: player.dimension.id,
    bits: 0,
    bounds: {
      lx: leftX,
      lz: leftZ,
      rx: rightX,
      rz: rightZ
    },
    members: [],
    subdivisions: [],
    version: "1.0.7"
  }
  
  l.push(data)
  Database.store("landlocker:claims", l)

  return {
    message: "§a" + messages.CreateClaimSuccess,
    status: CustomCommandStatus.Success
  }
})