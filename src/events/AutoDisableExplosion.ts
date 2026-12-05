import { world, system} from "@minecraft/server"
import { Database } from "../utilities/DatabaseHandler"
import { LandInformation, Bits } from "../utilities/Utils"

world.afterEvents.playerLeave.subscribe((e) => {
  disableClaimExplosions(e.playerName)
})

system.beforeEvents.shutdown.subscribe(() => {
  world.getPlayers().forEach(player => {
    disableClaimExplosions(player.name)
  })
})

function disableClaimExplosions(playerName: string) {
  let lands = Database.fetch("landlocker:claims", true)
  for(let land of lands.filter((data: LandInformation) => data?.owner?.name === playerName && data?.bits & Bits.allowExplosions )) {
    land.Bits & ~Bits.allowExplosions;
  }
  Database.store("landlocker:claims", lands)
}