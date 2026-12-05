import { system, Player, CustomCommandStatus, CustomCommandParamType } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandMember, LandSubdivision, Bits } from "../utilities/Utils.js";

const commandInformation = {
  name: "trustlist",
  description: "Lists the permissions for the claim you're standing in.",
  aliases: [],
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

  const c = Utils.isLand(player);
  const s = Utils.isSubLand(player);

  let lands: LandInformation[] | null = Database.fetch("landlocker:claims", true) as LandInformation[];
  if(!c) return {
    message: messages.TrustListNoClaim,
    status: CustomCommandStatus.Failure
  };
  
  let land: LandSubdivision | LandInformation;
  if(s) {
    land = s.data;
  } else {
    land = lands.find(d => d?.id === c?.id) as LandInformation;
  }
  
  let manage: string = "", build: string = "", containers: string = "", access: string = "";
  
  if(land?.bits & Bits.permissionTrust) {
    manage += "public ";
  } else if(land?.bits & Bits.fullTrust) {
    build += "public ";
  } else if(land?.bits & Bits.containerTrust) {
    containers += "public ";
  } else if(land?.bits & Bits.accessTrust) {
    access += "public ";
  }


  manage += land?.members.filter((d: LandMember) => d.bits & Bits.permissionTrust).map((m: LandMember) => m.name).join(" ");
  build += land?.members.filter((d: LandMember) => d.bits & Bits.fullTrust).map((m: LandMember) => m.name).join(" ");
  containers += land?.members.filter((d: LandMember) => d.bits & Bits.containerTrust).map((m: LandMember) => m.name).join(" ");
  access += land?.members.filter((d: LandMember) => d.bits & Bits.accessTrust).map((m: LandMember) => m.name).join(" ");
  
  return {
    message: `§b${messages.TrustListHeader}
§6>${manage}
§e>${build}
§a>${containers}
§9>${access}
§6${messages.Manage} §e${messages.Build} §a${messages.Containers} §9${messages.Access}`,
    status: CustomCommandStatus.Success
  };
})