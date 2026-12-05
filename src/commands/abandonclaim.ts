import { system, Player, CustomCommandStatus } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandSubdivision } from "../utilities/Utils.js";

const commandInformation = {
  name: "abandonclaim",
  description: "Deletes the claim you're standing in.",
  aliases: ["declaim", "unclaim"],
  usage:[]
}

let cooldowns = new Map()
Utils.registerCommand(commandInformation, (origin) => {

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

  const c: LandInformation | null = Utils.isLand(player);
  const sub: any = Utils.isSubLand(player);
  const isOwner: boolean = c?.owner?.id === player.persistentId;

  if(!isOwner) return {
    message: messages.AbandonClaimMissing,
    status: CustomCommandStatus.Failure
  }
  
  let lands: LandInformation[] = Database.fetch("landlocker:claims", true) as LandInformation[] || [];
  if(sub) {
    let land: LandInformation | undefined = lands.find(d => d.id === sub.parent);
    if(land) 
      land.subdivisions = land?.subdivisions.filter(d => !(
        d.bounds.lx === sub.data.bounds.lx &&
        d.bounds.rx === sub.data.bounds.rx &&
        d.bounds.lz === sub.data.bounds.lz &&
        d.bounds.rz === sub.data.bounds.rz
      ))
  } else {
    lands = lands.filter(d => !(d.id === c?.id && d.owner?.id === player.persistentId));
  }
  
  Database.store("landlocker:claims", lands);
  
  return {
    message: "§a" + messages.AbandonSuccess.replace("{0}", `${Utils.claimBlocks(player)}`),
    status: CustomCommandStatus.Success
  }
})