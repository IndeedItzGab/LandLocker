import { world, Player } from "@minecraft/server"

world.afterEvents.playerSpawn.subscribe((event) => {
  const player: Player = event.player;
  if(player.playerPermissionLevel === 2 && !player.getDynamicProperty("landlocker:initialProvider")) {
    player.setDynamicProperty("landlocker:initialProvider", true);
    player.runCommand(`give @s landlocker:setting`);
    player.sendMessage(`§eA configuration file of LandLocker was given to you.`);
  }
})