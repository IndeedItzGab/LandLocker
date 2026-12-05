import { world, system } from "@minecraft/server"
import { Database } from "../utilities/DatabaseHandler"
import { LandLockerSettings, LandInformation } from "../utilities/Utils.js"

system.run(() => {
  const lands: LandInformation[] = Database.fetch("landlocker:claims", true);
  let setting: LandLockerSettings = Database.fetch("landlocker:setting") as LandLockerSettings;
  const version = Database.fetch("landlocker:version")
  if(!version || version !== "1.1.4") {
    setting = {
      commands: {
        cooldown: setting?.commands?.cooldown ?? 20
      },
      claims: {
        protectCreatures: setting?.claims?.protectCreatures ?? true,
        enderPearlsRequireAccessTrust: setting?.claims?.enderPearlsRequireAccessTrust ?? true,
        initialBlocks: setting?.claims?.initialBlocks ?? 100,
        claimBlocksAccruedPerHour: setting?.claims?.claimBlocksAccruedPerHour ?? 100,
        accruedIdleThreshold: setting?.claims?.accruedIdleThreshold ?? 60,
        maxAccruedClaimBlocks: setting?.claims?.maxAccruedClaimBlocks ?? 80000,
        automaticNewPlayerClaimsRadius: setting?.claims?.automaticNewPlayerClaimsRadius ?? 4,
        minSize: setting?.claims?.minSize ?? 5,
        minWide: setting?.claims?.minWide ?? 5,
        investigationTool: setting?.claims?.investigationTool ?? "minecraft:stick",
        modificationTool: setting?.claims?.modificationTool ?? "minecraft:golden_shovel",
      },
      pvp: {
        combatTimeoutSeconds: setting?.pvp?.combatTimeoutSeconds ?? 15,
        allowCombatItemDrop: setting?.pvp?.allowCombatItemDrop ?? false, // *
        protectEmptyInventories: setting?.pvp?.protectEmptyInventories ?? false, // *
        protectPlayersInLandClaims:{
          playerOwnedClaims: setting?.pvp?.protectPlayersInLandClaims?.playerOwnedClaims ?? true,
          administrativeClaims: setting?.pvp?.protectPlayersInLandClaims?.administrativeClaims ?? true
        }
      }
    }
    Database.store("landlocker:setting", setting)
    Database.store("landlocker:version", "1.1.4")
  }
})