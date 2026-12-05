import { world, Player, system } from "@minecraft/server"
import { messages } from "../messages.js"
import { Database } from "../utilities/DatabaseHandler.js"
import { Utils, LandLockerSettings, LandInformation } from "../utilities/Utils.js"

interface Combat {
  name: string;
  id: string;
  time: number;
}

world.beforeEvents.entityHurt.subscribe((event) => {
  if(!event.damageSource.damagingEntity || !(event.damageSource.damagingEntity instanceof Player) || !event.hurtEntity || !(event.hurtEntity instanceof Player)) return

  const setting: LandLockerSettings = Database.fetch("landlocker:setting");
  const CombatTimeoutSeconds: number = setting.pvp["combatTimeoutSeconds"];
  const attacker: Player = event.damageSource.damagingEntity as Player;
  const victim: Player = event.hurtEntity as Player;

  let combatData = Database.fetch("landLocker:combatData", true)
  const victimData: Combat = combatData.find((d: Combat) => d.id === victim.persistentId) as Combat;
  const suspectData: Combat = combatData.find((d: Combat) => d.id === attacker.persistentId) as Combat;

  
  try {
    if(suspectData?.time <= system.currentTick || !suspectData) {
      // Check if attacker is in a protected land claim
      const land: LandInformation | null = Utils.isLand(attacker);
      const isProtected = land?.owner ? setting.pvp.protectPlayersInLandClaims["playerOwnedClaims"] : setting.pvp.protectPlayersInLandClaims["administrativeClaims"]
      if(isProtected && land) {
        event.cancel = true;
        return attacker.sendMessage(`§c${messages.CantFightWhileImmune}`)
      }
      
      if(setting?.pvp?.protectEmptyInventories) {
        // Check if attacker has an empty inventory
        const inv = attacker?.getComponent("inventory")?.container
        if(inv?.size === inv?.emptySlotsCount) {
          event.cancel = true;
          return attacker.sendMessage(`§c${messages.CantFightWhileImmune}`)
        }
      }
    }
    
    if(victimData?.time <= system.currentTick || !victimData) {
      // Check if victim is in a protected land claim
      const land =  Utils.isLand(victim);
      const isProtected = land?.owner ? setting.pvp.protectPlayersInLandClaims["playerOwnedClaims"] : setting.pvp.protectPlayersInLandClaims["administrativeClaims"]
      if(isProtected && land) {
        event.cancel = true;
        return attacker.sendMessage(`§c${messages.PlayerInPvPSafeZone}`)
      }

      if(setting?.pvp?.protectEmptyInventories) {
        // Check if victim has an empty inventory
        const inv = victim?.getComponent("inventory")?.container
        if(inv?.size === inv?.emptySlotsCount) {
          event.cancel = true;
          return attacker.sendMessage(`§c${messages.ThatPlayerPvPImmune}`)
        }
      }
    }
    
    !victimData ? 
      combatData.push({ name: event.hurtEntity.name, time: system.currentTick + (CombatTimeoutSeconds*20)}) :
      victimData.time = system.currentTick + (CombatTimeoutSeconds*20)

    !suspectData ?
      combatData.push({ name: event.damageSource.damagingEntity.name, time: system.currentTick + (CombatTimeoutSeconds*20)}) :
      suspectData.time = system.currentTick + (CombatTimeoutSeconds*20)

    Database.store("landLocker:combatData", combatData);
  } catch (error) {
    console.error(error)
  } 
})