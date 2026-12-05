import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "adminclaims",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Switches the shovel tool to administrative claims mode.",
  aliases: ["ac"],
  usage:[]
}

Utils.registerCommand(commandInformation, (origin) => {
  if(!origin.sourceEntity || !(origin.sourceEntity instanceof Player)) return {
    message: "This command can only be executed by a player.",
    status: CustomCommandStatus.Failure
  }

  const player: Player = origin.sourceEntity;
  player.setDynamicProperty("landlocker:shovelMode", "ac");

  return {
    message: "§a" + messages.AdminClaimsMode,
    status: CustomCommandStatus.Success
  }
})