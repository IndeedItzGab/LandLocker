import { world, system, Player, Dimension, MolangVariableMap } from "@minecraft/server"
import { Database } from "../utilities/DatabaseHandler";
import { Utils, LandInformation, LandLockerSettings, LandSubdivision, particlePresets, blockFaces } from "../utilities/Utils";
import { messages } from "../messages";

interface VisualData {
  land: LandInformation | LandSubdivision;
  primaryBorder: keyof typeof particlePresets;
  secondaryBorder: keyof typeof particlePresets;
}

let show = new Map();

world.afterEvents.playerHotbarSelectedSlotChange.subscribe((event) => {
  const player: Player = event.player;
  const dimension: Dimension = player.dimension;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting");

  if(event.itemStack?.typeId === setting.claims["modificationTool"]) {
    // Start showing with interval per second

    if(["ac", "sc"].includes(player.getDynamicProperty("landlocker:shovelMode") as string)) {
      player.setDynamicProperty("landlocker:shovelMode", undefined);
      player.sendMessage(`§e${messages.ShovelBasicClaimMode}`);
    }
      

    player.sendMessage(`§e${messages.RemainingBlocks.replace("{0}", `${Utils.claimBlocks(player)}`)}`);
    show.set(player.name, system.runInterval(() => {
      const lands: LandInformation[] | null = Database.fetch("landlocker:claims", true) as LandInformation[];
      const adminClaim = lands.filter(data => !data.owner && player.playerPermissionLevel === 2);
      const claim = lands.filter(data => data.owner?.id === player?.persistentId)
      const visualDatas: VisualData[] = [] as VisualData[];

      // Administrative Claims
      for(const data of adminClaim) {
        visualDatas.push({
          land: data,
          primaryBorder: "glowstone",
          secondaryBorder: "pumpkin"
        })
        for(const sub of data.subdivisions) {
          visualDatas.push({
            land: sub,
            primaryBorder: "iron_block",
            secondaryBorder: "wool"
          })
        }
      }

      // Normal Basic Claims
      for(const data of claim) {
        visualDatas.push({
          land: data,
          primaryBorder: "glowstone",
          secondaryBorder: "gold_block"
        })
        for(const sub of data.subdivisions) {
          visualDatas.push({
            land: sub,
            primaryBorder: "iron_block",
            secondaryBorder: "wool"
          })
        }
      }

      const claimData = JSON.parse(player.getDynamicProperty("landlocker:claimData") as string ?? "{}"); // Diamond Block stuff for claiming

      if(claimData.x) {
        for (const face of blockFaces) {
          const molang = new MolangVariableMap();
          molang.setFloat("variable.face_x", face.x);
          molang.setFloat("variable.face_y", face.y * -1);
          molang.setFloat("variable.face_z", face.z);
          molang.setFloat("variable.shade", face.shade);
          try {
            dimension.spawnParticle(
              claimData.block,
              {
                x: claimData.x + 0.5 + face.x * 0.506,
                y: claimData.y + 0.5 + face.y * 0.506,
                z: claimData.z + 0.5 + face.z * 0.506
              },
              molang
            );
          } catch {}
        }
      }

      for(const visualData of visualDatas) {
        Utils.Visualization(visualData, dimension);
      }
    }, 20))
  } else {
    const interval = show.get(player.name)
    if(interval) {
      system.clearRun(interval)
    }
    player.setDynamicProperty("landlocker:edit", "{}");
    player.setDynamicProperty("landlocker:claimData", "{}");
  }
})