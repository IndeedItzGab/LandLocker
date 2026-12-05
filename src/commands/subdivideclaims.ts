import { system, Player, CustomCommandStatus, CustomCommandParamType } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../utilities/Utils.js";

const commandInformation = {
  name: "subdivideclaims",
  description: "Switches your shovel to subdivision mode, so you can subdivide your claims.",
  aliases: ["sc"],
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

  player.setDynamicProperty("landlocker:shovelMode", "sc");

  return {
    message: "§a" + messages.SubdivisionMode,
    status: CustomCommandStatus.Success
  }
})