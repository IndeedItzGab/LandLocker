import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "transferclaim",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Converts an administrative claim to a private claim.",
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
  if(!origin.sourceEntity || !(origin.sourceEntity instanceof Player)) return {
    message: "This command can only be executed by a player.",
    status: CustomCommandStatus.Failure
  }
  
  const player: Player = origin.sourceEntity;
  const c = Utils.isLand(player);
  const isSub = Utils.isSubLand(player);

  const players = Database.fetch("landlocker:players", true);
  let targetPlayerData = players.find((data: LandPlayerProperties) => data.name === targetPlayerName);

  if(!c) return  {
    message: messages.TransferClaimMissing,
    status: CustomCommandStatus.Failure
  }
  if(isSub) return {
    message: messages.TransferTopLevel,
    status: CustomCommandStatus.Failure
  }

  //if(c?.owner) return player.sendMessage(`§c${messages.TransferClaimAdminOnly}`)
  if(!targetPlayerData) return {
    message: messages.PlayerNotFound2,
    status: CustomCommandStatus.Failure
  }
  
  const lands = Database.fetch("landlocker:claims", true);
  const land = lands.find((d: LandInformation) => d.id === c.id);
  land.owner = {
    name: targetPlayerData.name,
    id: targetPlayerData.id
  }
  Database.store("landlocker:claims", lands);
  
  return {
    message: "§a" + messages.TransferSuccess,
    status: CustomCommandStatus.Success
  }
})