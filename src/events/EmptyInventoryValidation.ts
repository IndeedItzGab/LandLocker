import { world, Player } from "@minecraft/server"
import { messages } from "../messages.js"
import { LandLockerSettings } from "../utilities/Utils.js"
import { Database } from "../utilities/DatabaseHandler.js"

world.afterEvents.playerInventoryItemChange.subscribe((event) => {
  const player: Player = event.player
  const inv = player.getComponent("inventory")?.container
  const settings: LandLockerSettings = Database.fetch("landlocker:settings");

  if(!settings?.pvp?.protectEmptyInventories) return;

  if(inv?.size === inv?.emptySlotsCount && !player.getDynamicProperty("landlocker:emptyInventory")) {
    player.setDynamicProperty("landlocker:emptyInventory", true);
    player.sendMessage(`§e${messages.PvPImmunityStart}`);
  } else if(inv?.size !== inv?.emptySlotsCount && player.getDynamicProperty("landlocker:emptyInventory")) {
    player.setDynamicProperty("landlocker:emptyInventory", undefined);
    player.sendMessage(`§e${messages.PvPImmunityEnd}`);
  }
})

