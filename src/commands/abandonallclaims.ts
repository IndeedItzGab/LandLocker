import { system, Player, CustomCommandStatus, CustomCommandParamType } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation } from "../utilities/Utils.js";

const commandInformation = {
  name: "abandonallclaims",
  description: "Deletes all of your claims.",
  aliases: [],
  usage:[
    {
      name: "args",
      type: CustomCommandParamType.String,
      optional: true
    }
  ]
}

let cooldowns = new Map()
Utils.registerCommand(commandInformation, (origin, args) => {

  if(!origin.sourceEntity || !(origin.sourceEntity instanceof Player)) return {
    message: "This command can only be executed by a player.",
    status: CustomCommandStatus.Failure
  }

  const player: Player = origin.sourceEntity;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting");
  let message: string;

  if(player.getDynamicProperty("deleteAllLandQuery") && args === "confirm") {
    player.setDynamicProperty("deleteAllLandQuery", undefined);
    Database.store("landlocker:claims", (Database.fetch("landlocker:claims", true) as LandInformation[]).filter(data => data.owner?.id !== player.persistentId));
    cooldowns.set(player.id, {tick: system.currentTick + setting.commands["cooldown"]*20});
    message = messages.SuccessfulAbandon.replace("{0}", `${Utils.claimBlocks(player)}`);
  } else {
    player.setDynamicProperty("deleteAllLandQuery", true);
    message = messages.ConfirmAbandonAllClaims;
  }
  

  return {
    message: "§a" + message,
    status: CustomCommandStatus.Success
  }
})