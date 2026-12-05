import { world, system, Player, Block, Dimension } from "@minecraft/server"
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandSubdivision } from "../utilities/Utils.js";

interface LandLockerEdit {
  type: string;
  id: string;
  index?: number;
  position: {
    x: number;
    z: number;
  };
}

world.beforeEvents.playerBreakBlock.subscribe((e) => resize(e))
world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
  if(e.isFirstEvent) resize(e)
})

function resize(event: any) {
  const setting: LandLockerSettings = Database.fetch("landlocker:setting");
  const player: Player = event.player;
  const block: Block = event.block;
  const dimension: Dimension = event.player.dimension;
  const isAdmin: boolean = player.playerPermissionLevel === 2;
  const isLand: LandInformation | null = Utils.isLand(block);
  const editingData: LandLockerEdit = JSON.parse(player.getDynamicProperty("landlocker:edit") as string ?? "{}") as LandLockerEdit;
  const usedItem = player?.getComponent("inventory")?.container?.getItem(player?.selectedSlotIndex)
  if(usedItem?.typeId !== setting.claims["modificationTool"]) return;
  
  const lands: LandInformation[] | [] = Database.fetch("landlocker:claims", true) as LandInformation[] | [];
  // Responsible for declaring which claim will be adjusted
  if(!editingData.type) {
    for(const land of lands) {
      const x = block?.location.x === land.bounds.lx ? true
              : block?.location.x === land.bounds.rx ? false : null;
      const z = block?.location.z === land.bounds.lz ? true
              : block?.location.z === land.bounds.rz ? false : null;

      if(x !== null && z !== null) {
        player.setDynamicProperty("landlocker:edit", JSON.stringify({
          type: "basic",
          id: land.id,
          position: {
            x: x,
            z: z
          }
        }));
        event.cancel = true;
        return player.sendMessage(`§e${messages.ResizeStart}`);
      }
    
      for(const [index, subdivision] of land.subdivisions.entries()) {
        const x = block?.location.x === subdivision.bounds.lx ? true
                : block?.location.x === subdivision.bounds.rx ? false : null;
        const z = block?.location.z === subdivision.bounds.lz ? true
                : block?.location.z === subdivision.bounds.rz ? false : null;

        if(x === null || z === null) continue;
        player.setDynamicProperty("landlocker:edit", JSON.stringify({
          type: "subdivision",
          id: land.id,
          index: index,
          position: {
            x: x,
            z: z
          }
        }));

        event.cancel = true;
        return player.sendMessage(`§e${messages.ResizeStart}`);
      }
    }
  }
  
  // Declare which side will get adjust
  for(const data of lands.filter((d: LandInformation) => d.owner?.id === player.persistentId || (!d.owner && isAdmin))) {

    const index = Number(editingData.index);
    const subdivision = data.subdivisions[index];
    system.run(() => { // system.run() is required to delay the process so it won't get conflicted with ClaimWithTool.ts
      player.setDynamicProperty("landlocker:edit", "{}");
    })

    if(editingData?.type == "subdivision" && data.id === editingData?.id && subdivision) {
      // Subdivision Finalizer
      event.cancel = true;
      
      if(!isLand || (!isLand?.owner && !isAdmin) || (isLand?.owner?.id !== player.persistentId))
        return player.sendMessage(`§c${messages.DeleteClaimMissing}`); // Unsure message
      if(Utils.isOverlappingLand(player, subdivision.bounds, data.id, index))
        return player.sendMessage(`§c${messages.CreateSubdivisionOverlap}`);

      newSize(subdivision, block, {x: editingData.position.x, z: editingData.position.z});
      player.sendMessage(`§a${messages.ClaimResizeSuccess.replace("{0}", `${Utils.claimBlocks(player)}`)}`);
    } else {
      // Basic Claims Finalizer
      if(data?.id === editingData.id) {
        // Check if the player have enough claim blocks.
        event.cancel = true;
        newSize(data, block, {x: editingData.position.x, z: editingData.position.z});
        
        const isAdminMode = player.getDynamicProperty("landlocker:shovelMode") == "ac";
        const isSubdivideClaim = player.getDynamicProperty("landlocker:shovelMode") == "sc";
        const permutationClaimBlocks = Utils.claimBlocks(player, data.id) - (Math.abs(data.bounds.rx - data.bounds.lx) + 1) * (Math.abs(data.bounds.rz - data.bounds.lz) + 1)
        if(permutationClaimBlocks < 0 && data.owner)
          return player.sendMessage(`§c${messages.ResizeNeedMoreBlocks.replace("{0}", `${Math.abs(permutationClaimBlocks)}`)}`)
        if((((Math.abs(data.bounds.rx - data.bounds.lx) + 1) * (Math.abs(data.bounds.rz- data.bounds.lz) + 1)) < (setting.claims["minSize"]*setting.claims["minSize"])) && !isAdminMode && !isSubdivideClaim)
          return player.sendMessage(`§c${messages.ResizeClaimInsufficientArea.replace("{0}", `${setting.claims["minSize"]*setting.claims["minSize"]}`)}`)
        if((data.bounds.lx + setting.claims["minWide"] > data.bounds.rx || data.bounds.lz + setting.claims["minWide"] > data.bounds.rz) && !isAdminMode && !isSubdivideClaim)
          return player.sendMessage(`§c${messages.NewClaimTooNarrow.replace("{0}", `${setting.claims["minWide"]}`)}`);
        if(Utils.isOverlappingLand(player, data.bounds, data.id))
          return player.sendMessage(`§c${messages.ResizeFailOverlap}`);
        if(data.subdivisions.some((sub: LandSubdivision) => data.bounds.lx > sub.bounds.lx || data.bounds.rx < sub.bounds.rx || data.bounds.lz > sub.bounds.lz || data.bounds.rz < sub.bounds.rz))
          return player.sendMessage(`§c${messages.ResizeFailWentOutside}`);

        
        player.sendMessage(`§e${messages.ClaimResizeSuccess.replace("{0}", `${!data.owner ? 0 : Utils.claimBlocks(player)}`)}`)
      }
    }
  }
  
  Database.store("landlocker:claims", lands);
}

function newSize(data: LandInformation | LandSubdivision, block: Block, position: any) {
  if(data.bounds.rx <= block.location.x && position.x) {
    data.bounds.lx = data.bounds.rx;
    data.bounds.rx = block.location.x;
  } else if(data.bounds.lx >= block.location.x && !position.x) {
    data.bounds.rx = data.bounds.lx;
    data.bounds.lx = block.location.x;
  } else if(position.x) {
    data.bounds.lx = block.location.x;
  } else if(!position.x) {
    data.bounds.rx = block.location.x
  }

  if(data.bounds.rz <= block.location.z && position.z) {
    data.bounds.lz = data.bounds.rz;
    data.bounds.rz = block.location.z;
  } else if(data.bounds.lz >= block.location.z && !position.z) {
    data.bounds.rz = data.bounds.lz;
    data.bounds.lz = block.location.z;
  } else if(position.z) {
    data.bounds.lz = block.location.z;
  } else if(!position.z) {
    data.bounds.rz = block.location.z
  }
}