import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel, SystemAfterEvents } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "deleteallclaims",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Deletes all of another player's claims.",
  aliases: [],
  usage:[
    {
      name: "player",
      type: CustomCommandParamType.String,
      optional: false
    }
  ]
}

Utils.registerCommand(commandInformation, (origin, targetPlayerName: string) => {
  if(!Database.fetch("landlocker:players", true).some((data: LandPlayerProperties) => data.name === targetPlayerName)) return {
    message: messages.PlayerNotFound2,
    status: CustomCommandStatus.Failure
  }

  const lands = Database.fetch("landlocker:claims", true).filter((data: LandInformation) => data.owner?.name !== targetPlayerName);
  Database.store("landlocker:claims", lands)

  return {
    message: "§a" + messages.DeleteAllSuccess.replace("{0}", targetPlayerName),
    status: CustomCommandStatus.Success
  }
})