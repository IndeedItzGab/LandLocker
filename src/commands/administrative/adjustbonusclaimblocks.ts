import { world, Player, CustomCommandParamType, CustomCommandStatus, CommandPermissionLevel} from "@minecraft/server"
import { messages } from "../../messages.js"
import { Database } from "../../utilities/DatabaseHandler.js"
import { Utils, LandPlayerProperties } from "../../utilities/Utils.js"

const commandInformation = {
  name: "adjustbonusclaimblocks",
  description: "Adds or subtracts bonus claim blocks for a player.",
  permissionLevel: CommandPermissionLevel.GameDirectors,
  aliases: ["acb"],
  usage:[
    {
      name: "player",
      type: CustomCommandParamType.String,
      optional: false
    },
    {
      name: "count",
      type: CustomCommandParamType.Integer,
      optional: false
    }
  ]
}

Utils.registerCommand(commandInformation, (origin, targetPlayerName: string, count: number) => {
  const players = Database.fetch("landlocker:players", true)
  let message: string;
  
  if(["everyone", "all"].includes(targetPlayerName)) {
    world.getPlayers().forEach(targetPlayer => {
      let playerData = players.find((data: LandPlayerProperties) => data.name.toLowerCase() === targetPlayer.name.toLowerCase())
      playerData.claimBlocks.bonus = Math.max(0, playerData.claimBlocks.bonus + count);
    })
    message = messages.AdjustBlocksAllSuccess.replace("{0}", `${count}`);
  } else {
    let targetPlayerData = players.find((data: LandPlayerProperties) => data.name.toLowerCase() === targetPlayerName.toLowerCase())
    if(!targetPlayerData) return {
      message: messages.PlayerNotFound2,
      status: CustomCommandStatus.Failure
    }

    targetPlayerData.claimBlocks.bonus = Math.max(0, targetPlayerData.claimBlocks.bonus + count);
    message = messages.AdjustBlocksSuccess.replace("{0}", targetPlayerName).replace("{1}", `${count}`).replace("{2}", targetPlayerData.claimBlocks.bonus)
  }

  Database.store("landlocker:players", players);
  return {
    message: "§a" + message,
    status: CustomCommandStatus.Success
  }
})