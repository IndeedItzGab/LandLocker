import { system, Player, CustomCommandStatus, CustomCommandParamType, CommandPermissionLevel } from "@minecraft/server";
import { messages } from "../../messages.js";
import { Database } from "../../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../../utilities/Utils.js";

const commandInformation = {
  name: "setaccruedclaimblocks",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  description: "Updates a player's accrued claim block total.",
  aliases: ["scb"],
  usage:[
      {
      name: "player",
      type: CustomCommandParamType.String,
      optional: false
    },
    {
      name: "amount",
      type: CustomCommandParamType.Integer,
      optional: false
    }
  ]
}

Utils.registerCommand(commandInformation, (origin, targetPlayerName: string, amount: number) => {
  const players= Database.fetch("landlocker:players", true);
  const targetPlayerData = players.find((data: LandPlayerProperties) => data.name === targetPlayerName);
  if(!targetPlayerData) return {
    message: messages.PlayerNotFound2,
    status: CustomCommandStatus.Failure
  }
    
  targetPlayerData.claimBlocks.play = amount;
  Database.store("landlocker:players", players);
 
  return {
    message: "§a" + messages.SetClaimBlocksSuccess,
    status: CustomCommandStatus.Success
  }
})