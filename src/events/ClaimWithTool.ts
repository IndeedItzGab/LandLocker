import { world, system, Player, Block } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandInformation, LandLockerSettings, LandSubdivision } from "../utilities/Utils.js";

interface LandLockerEdit {
  pending: boolean;
  type: string;
}

interface ClaimData {
  x: number;
  z: number;
}

// The other function related to claiming land with shovel would be in show.js file.
world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  if(!event.isFirstEvent) return;
  const player: Player = event.player;
  const block: Block = event.block;
  const isAdmin: boolean = player.playerPermissionLevel == 2;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting") as LandLockerSettings;
  const isLand: LandInformation | null = Utils.isLand(block);
  const mode: string = player.getDynamicProperty("landlocker:shovelMode") as string;
  const editingData: LandLockerEdit = JSON.parse(player.getDynamicProperty("landlocker:edit") as string ?? "{}") as LandLockerEdit;
  const claimData: ClaimData = JSON.parse(player.getDynamicProperty("landlocker:claimData") as string || "{}");
  const lands: LandInformation[] = Database.fetch("landlocker:claims", true);

  // Early exit to avoid further execution causing to decrease the performance of landlocker
  const usedItem = player?.getComponent("inventory")?.container?.getItem(player?.selectedSlotIndex)
  if(usedItem?.typeId !== setting.claims["modificationTool"] || editingData.type || editingData.pending) return;
  
  // Detect whether the targetted block is a corner of a subdivision
  if(isLand) {
    if(lands.some(land => {
      return land.subdivisions.some(d => {
        const x = block?.location.x === d.bounds.lx ? true : block?.location.x === d.bounds.rx ? false : null;
        const z = block?.location.z === d.bounds.lz ? true : block?.location.z === d.bounds.rz ? false : null;
        if(x === null || z === null) return
        return true
      })
    })) return
  }
  
  // Check whether it's claim's corner, then exit immdiately to avoid further execution that conflicts with claim resizing.
  if(lands.some(d => (
    (d.bounds.lx === block.location.x && d.bounds.lz === block.location.z) ||
    (d.bounds.lx === block.location.x && d.bounds.rz === block.location.z) ||
    (d.bounds.rx === block.location.x && d.bounds.rz === block.location.z) ||
    (d.bounds.rx === block.location.x && d.bounds.lz === block.location.z) 
  ))) return
  
  // Check whether it's claiming inside a claimed area.
  if(isLand && mode != "sc")
    return player.sendMessage(`§c${messages.CreateClaimFailOverlap}`)
  if(Utils.isSubLand(block) && mode == "sc")
    return player.sendMessage(`§c${messages.CreateSubdivisionOverlap}`)
  if((!isLand|| (!isLand?.owner && !isAdmin) || (isLand.owner && isLand.owner?.id !== player.persistentId)) && mode == "sc")
    return player.sendMessage(`§c${messages.DeleteClaimMissing}`) // Unsure message
  
  if(!claimData.x) {
    // This is reponsible for initial claiming (first corner)
    if(mode != "sc") {
      player.setDynamicProperty("landlocker:claimData", JSON.stringify({x: block.location.x, y: block.location.y, z: block.location.z, block: "landlocker:diamond_block"}));
      player.sendMessage(`§e${messages.ClaimStart}`)
    } else {
      player.setDynamicProperty("landlocker:claimData", JSON.stringify({x: block.location.x, y: block.location.y, z: block.location.z, block: "landwdlocker:iron_block"}));
      player.sendMessage(`§e${messages.SubdivisionStart}`)
    }
    event.cancel = true
  } else {
    // This is responsible for claiming the land (second corner)
    // Remove the claim data
    player.setDynamicProperty("landlocker:claimData", undefined);
    
    // Fetch all the corners' location and declare it as variables for further use.
    let leftX = Math.round(claimData.x);
    let leftZ = Math.round(claimData.z);
    let rightX = Math.round(block.location.x);
    let rightZ = Math.round(block.location.z);
    
    // These avoid twisted visualization
    if(leftX >= rightX) {
      rightX = leftX
      leftX = block.location.x
    }
    
    if(leftZ >= rightZ) {
      rightZ = leftZ
      leftZ = block.location.z
    }

    if(mode == "sc") {
      // Responsible for claiming a subdivided claim inside a claimed land.
      const land: LandInformation | null = lands.find(d => d.id === isLand?.id) as LandInformation;

      if(Utils.isOverlappingLand(player, { lx: leftX, rx: rightX, lz: leftZ, rz: rightZ}, land?.id, land.subdivisions.length))
        return player.sendMessage(`§c${messages.ResizeFailOverlapSubdivision}`)

      land.subdivisions.push({
        bounds: {
          lx: leftX,
          lz: leftZ,
          rx: rightX,
          rz: rightZ,
        },
        bits: 0,
        members: land.members
      })

      player.sendMessage(`§a${messages.SubdivisionSuccess}`)
    } else {
      // Responsible for claiming a whole new claim land
      const permutationClaimBlocks = Utils.claimBlocks(player) - (Math.abs(rightX - leftX) + 1) * (Math.abs(rightZ- leftZ) + 1) 
      const isAdminMode = mode == "ac";

      // Some important filter stuff
      if(permutationClaimBlocks < 0 && !isAdminMode)
        return player.sendMessage(`§c${messages.CreateClaimInsufficientBlocks.replace("{0}", `${Math.abs(permutationClaimBlocks)}`)}`)
      if((((Math.abs(rightX - leftX) + 1) * (Math.abs(rightZ- leftZ) + 1)) < (setting.claims["minSize"]*setting.claims["minSize"])) && !isAdminMode)
        return player.sendMessage(`§c${messages.ResizeClaimInsufficientArea.replace("{0}", `${setting.claims["minSize"]*setting.claims["minSize"]}`)}`)
      if((leftX + setting.claims["minWide"] > rightX || leftZ + setting.claims["minWide"] > rightZ) && !isAdminMode)
        return player.sendMessage(`§c${messages.NewClaimTooNarrow.replace("{0}", `${setting.claims["minWide"]}`)}`)
      if(Utils.isOverlappingLand(player, { lx: leftX, rx: rightX, lz: leftZ, rz: rightZ}, undefined)) 
        return player.sendMessage(`§c${messages.CreateClaimFailOverlapShort}`)

      lands.push({
        owner: isAdminMode ? undefined : {
          name: player.name,
          id: player.persistentId
        },
        id: Utils.randomID(),
        world: player.dimension.id,
        bounds: {
          lx: leftX,
          lz: leftZ,
          rx: rightX,
          rz: rightZ
        },
        bits: 0,
        members: [],
        subdivisions: [],
        version: "1.0.7"
      })

      player.sendMessage(`§a${messages.CreateClaimSuccess}`)
    }

    Database.store("landlocker:claims", lands);
    event.cancel = true;
  }
})