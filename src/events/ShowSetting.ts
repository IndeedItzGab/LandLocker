import { world, Player } from "@minecraft/server";
import { Gui } from "../gui/Handler.js";

world.afterEvents.itemUse.subscribe((event) => {

  const player: Player = event.source;
  if(event.itemStack.typeId !== "landlocker:setting") return;
  if(player.playerPermissionLevel !== 2)
    return player.sendMessage("§cYou do not have permission to use this item.")
    
  Gui.SettingMain(player)
})