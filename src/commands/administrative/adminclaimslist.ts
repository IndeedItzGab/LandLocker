import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "adminclaimslist",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Lists all administrative claims.",
  aliases: [],
  usage:[]
}

Utils.registerCommand(commandInformation, (origin) => {
  const adminLands = Database.fetch("landlocker:claims", true).filter((v: LandInformation) => !v.owner);
  let l = `§e${messages.ClaimsListHeader}:`
  
  for(const land of adminLands) {
    l +=`\n§eworld: x${land.bounds.rx}, z${land.bounds.lz}`;
  }

  return {
    message: l,
    status: CustomCommandStatus.Success
  }
})