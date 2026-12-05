import { world, Player } from "@minecraft/server";
import { Database } from "../utilities/DatabaseHandler";
import { LandLockerSettings } from "../utilities/Utils";

interface PlayersList {
  name: string;
  id: string;
  claimBlocks: {
    play: number;
    bonus: number;
  };
}

world.afterEvents.playerSpawn.subscribe((event) => {
  const player: Player = event.player;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting");
  const players: PlayersList[] = Database.fetch("landlocker:players", true) as PlayersList[];
  const playerData: PlayersList = players.find((e: PlayersList) => e.id === player.persistentId) as PlayersList;

  if(playerData) {
    // Change the name in the database if the player changed their gamertag
    if(playerData.name !== player.name) playerData.name = player.name;
  } else {
    // Push a new data if the player has not recently joined with LandLocker
    players.push({
      name: player.name,
      id: player.persistentId,
      claimBlocks: {
        play: setting.claims["initialBlocks"],
        bonus: 0
      }
    });
  }
    
  Database.store("landlocker:players", players);
})