import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "ignoreclaims",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Toggles ignore claims mode.",
  aliases: ["ic"],
  usage:[]
}

Utils.registerCommand(commandInformation, (origin) => {
  const player = origin.sourceEntity

  const isIgnoring = player?.getDynamicProperty("landlocker:ignoringClaims");
  player?.setDynamicProperty("landlocker:ignoringClaims", isIgnoring ? undefined : true)
  return {
    message: "§a" + (isIgnoring ? messages.RespectingClaims : messages.IgnoringClaims),
    status: CustomCommandStatus.Success
  }
})