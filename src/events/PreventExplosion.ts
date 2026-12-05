import { world } from "@minecraft/server"
import { Utils, Bits } from "../utilities/Utils.js";

world.beforeEvents.explosion.subscribe((event) => {
  let affectedBlocks = event.getImpactedBlocks().filter(block => {
    const land = Utils.isLand(block);
    return land ? land?.bits & Bits.allowExplosions : true
  })
  event.setImpactedBlocks(affectedBlocks)
})