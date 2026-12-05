import { world } from "@minecraft/server"
import { messages } from "../messages.js"
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils } from "../utilities/Utils.js";

world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  if(!event.isFirstEvent) return;
  const player = event.player;
  const block = event.block;
  const equipment = event.itemStack?.typeId;
  const setting = Database.fetch("landlocker:setting");

  if(equipment === setting.claims["investigationTool"]) {
    const land = Utils.isLand(block);
    if(!land) return player.sendMessage(`§b${messages.BlockNotClaimed}`);
    const owner = land.owner ? land.owner.name : messages.OwnerNameForAdminClaims;
    let message = `§b${messages.BlockClaimed.replace("{0}", owner)}`;
    message += `\n §b ${Math.abs(land.bounds.rx - land.bounds.lx) + 1}x${Math.abs(land.bounds.rz- land.bounds.lz) + 1}=${(Math.abs(land.bounds.rx - land.bounds.lx) + 1)*(Math.abs(land.bounds.rz- land.bounds.lz) + 1)}`
    player.sendMessage(message);
  }
})