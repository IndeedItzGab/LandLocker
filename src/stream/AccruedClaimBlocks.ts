import { world, system } from "@minecraft/server";
import { Database } from "../utilities/DatabaseHandler";
import { LandPlayerProperties } from "../utilities/Utils";


const playerTime = new Map()
world.afterEvents.playerJoin.subscribe((event) => playerTime.set(event.playerId, Date.now()))
world.afterEvents.playerLeave.subscribe((event) => playerTime.delete(event.playerId))

// Deliver the accrued blocks per 5 minutes, dividing the given deliver value with 12. 
system.runInterval(() => {
  const setting = Database.fetch("landlocker:setting");
  const playersList = Database.fetch("landlocker:players", true);
  for(const player of world.getPlayers()) {
    const time = playerTime.get(player.id)

    // Ensure the player is always in the list
    if(!time) {
      playerTime.set(player.id, Date.now())
    }

    if(player.isIdle() || time + 5*60*1000 >= Date.now()) continue;
    const playerData: LandPlayerProperties = playersList.find((data: LandPlayerProperties) => data.id === player.persistentId);
    playerData.claimBlocks.play += Math.min(setting.claims["maxAccruedClaimBlocks"], setting.claims["claimBlocksAccruedPerHour"] / 12)
    Database.store("landlocker:players", playersList);
    playerTime.set(player.id, Date.now());
  }
}, 5*20)
