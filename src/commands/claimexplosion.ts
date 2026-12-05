import { system, Player, CustomCommandStatus, CustomCommandParamType } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties, Bits } from "../utilities/Utils.js";

const commandInformation = {
  name: "claimexplosion",
  description: "Toggles whether explosives may be used in specific land claim.",
  aliases: ["claimexplosions"],
  usage:[]
}

let cooldowns = new Map()
Utils.registerCommand(commandInformation, (origin) => {

  if(!origin.sourceEntity || !(origin.sourceEntity instanceof Player)) return {
    message: "This command can only be executed by a player.",
    status: CustomCommandStatus.Failure
  }
  const player: Player = origin.sourceEntity;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting");

  // Cooldown
  const cooldown: {tick: number} | undefined = cooldowns.get(player.id)
  if(cooldown && cooldown.tick >= system.currentTick) {
    return {
      message: messages.CommandCooldown.replaceAll("{0}", `${(cooldown.tick - system.currentTick) / 20}`),
      status: CustomCommandStatus.Failure
    }
  } else {
    cooldowns.set(player.id, {tick: system.currentTick + setting.commands["cooldown"]*20})
  }

  const c: LandInformation | null = Utils.isLand(player);
  const isOwner = c?.owner?.id === player.persistentId || (!c?.owner && player.playerPermissionLevel === 2);
  const lands: LandInformation[] | [] = Database.fetch("landlocker:claims", true);

  if(!c || !isOwner) return {
    message: messages.DeleteClaimMissing,
    status: CustomCommandStatus.Failure
  }
  
  const land: LandInformation = lands.find(land => land.id === c.id) as LandInformation;
  land.bits ^= Bits.allowExplosions;
  Database.store("landlocker:claims", lands);

  return {
    message: "§a" + (!(c.bits & Bits.allowExplosions) ? messages.ExplosivesEnabled : messages.ExplosivesDisabled),
    status: CustomCommandStatus.Success
  }
})