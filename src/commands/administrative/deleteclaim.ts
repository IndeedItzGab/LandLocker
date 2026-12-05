import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "deleteclaim",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Deletes the claim you're standing in, even if it's not your claim.",
  aliases: ["dl"],
  usage:[]
}

const confirmations = new Map();
Utils.registerCommand(commandInformation, (origin) => {
  if(!origin.sourceEntity || !(origin.sourceEntity instanceof Player)) return {
    message: "This command can only be executed by a player.",
    status: CustomCommandStatus.Failure
  }

  const player: Player = origin.sourceEntity

  const c = Utils.isLand(player);
  if(!c) return {
    message: messages.DeleteClaimMissing,
    status: CustomCommandStatus.Failure
  }

  if(c.subdivisions.length !== 0 && confirmations.get(player.persistentId) !== c.id) {
    confirmations.set(player.persistentId, c.id);
    return {
      message: messages.DeletionSubdivisionWarning,
      status: CustomCommandStatus.Failure
    }
  }
    
  confirmations.delete(player.persistentId)
  Database.store("landlocker:claims", Database.fetch("landlocker:claims", true).filter((data: LandInformation) => data?.id !== c?.id))

  return {
    message: "§a" + messages.DeleteSuccess,
    status: CustomCommandStatus.Success
  }
})