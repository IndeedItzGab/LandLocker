import { system, Player, CustomCommandStatus, CustomCommandParamType } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties } from "../utilities/Utils.js";

const commandInformation = {
  name: "claimlist",
  description: "Lists a player's claims and claim block details.",
  aliases: ["claimslist"],
  usage:[
    {
      name: "player",
      type: CustomCommandParamType.String,
      optional: true
    }
  ]
}

let cooldowns = new Map()
Utils.registerCommand(commandInformation, (origin, targetPlayerName: string | null) => {

  if(!origin.sourceEntity || !(origin.sourceEntity instanceof Player)) return {
    message: "This command can only be executed by a player.",
    status: CustomCommandStatus.Failure
  }
  const player: Player = origin.sourceEntity;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting");

  // Cooldown
  const cooldown: {tick: number} | undefined = cooldowns.get(player.id)
  if(cooldown && cooldown.tick >= system.currentTick) {
    return {
      message: messages.CommandCooldown.replaceAll("{0}", `${(cooldown.tick - system.currentTick) / 20}`),
      status: CustomCommandStatus.Failure
    }
  } else {
    cooldowns.set(player.id, {tick: system.currentTick + setting.commands["cooldown"]*20})
  }

  const lands: LandInformation[] = (Database.fetch("landlocker:claims", true) as LandInformation[]).filter(v => v.owner?.id === player.persistentId);
  const target: string = targetPlayerName || player.name
  const playerStatus: LandPlayerProperties | undefined = (Database.fetch("landlocker:players", true) as LandPlayerProperties[]).find(data => data?.name === target)

  if(!playerStatus) return {
      message: messages.PlayerNotFound2,
      status: CustomCommandStatus.Failure
  }
  
  const play: number = Math.floor(playerStatus.claimBlocks.play)
  const bonus: number = playerStatus.claimBlocks.bonus
  let l = ''
  
  if(lands.length === 0) return {
    message: `§e${messages.StartBlockMath.replace("{0}", `${play}`).replace("{1}", `${bonus}`).replace("{2}", `${play + bonus}`)}`,
    status: CustomCommandStatus.Success
  }
  
  for(const land of lands) {
    l +=`\n§eworld: x${land.bounds.rx}, z${land.bounds.lz}${messages.ContinueBlockMath.replace("{0}", `${(Math.abs(land.bounds.rx - land.bounds.lx) + 1) * (Math.abs(land.bounds.rz - land.bounds.lz) + 1)}`)}`;
  }

  return {
    message: `§e${messages.StartBlockMath.replace("{0}", `${play}`).replace("{1}", `${bonus}`).replace("{2}", `${play + bonus}`)}\n${messages.ClaimsListHeader}` + l + `§e\n${messages.EndBlockMath.replace("{0}", `${Utils.claimBlocks(player)}`)}`,
    status: CustomCommandStatus.Success
  }
})