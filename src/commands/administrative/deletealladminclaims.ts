import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel, SystemAfterEvents } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "deletealladminclaims",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Deletes all administrative claims.",
  aliases: [],
  usage:[]
}

Utils.registerCommand(commandInformation, (origin) => {
  Database.store("landlocker:claims", Database.fetch("landlocker:claims", true).filter((data: LandInformation) => data.owner))
  return {
    message: "§aA" + messages.AllAdminDeleted,
    status: CustomCommandStatus.Success
  }
})