import { system, Player, CustomCommandStatus, CustomCommandParamType } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties, LandMember, Bits, LandSubdivision } from "../utilities/Utils.js";

const commandInformation = {
  name: "untrust",
  description: "Revokes any permissions granted to a player in your claim.",
  aliases: [],
  usage:[
      {
      name: "player",
      type: CustomCommandParamType.String,
      optional: false
    }
  ]
}

let cooldowns = new Map()
Utils.registerCommand(commandInformation, (origin, targetPlayerName: string) => {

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
  const isAdmin = player.playerPermissionLevel === 2;
  const isOwner = c?.owner?.id === player.persistentId;
  const targetPlayerInfo: LandPlayerProperties = Database.fetch("landlocker:players", true).find((data: LandPlayerProperties) => data.name === targetPlayerName)
  let lands: LandInformation[] | null = Database.fetch("landlocker:claims", true) as LandInformation[];
  
  if(!["all", "public"].includes(targetPlayerName.toLowerCase()) && !targetPlayerInfo) return {
    message: messages.PlayerNotFound2,
    status: CustomCommandStatus.Failure
  }

  if (c?.id) {
    const land: LandInformation = lands.find(v => v.id === c.id) as LandInformation;
    land.members = land.members || [];
    
    if(!isOwner && (!isAdmin || !player.hasTag("landlocker:ignoringClaims"))) {
      if(["all", "public", "everyone"].includes(targetPlayerName.toLowerCase())) return {
        message: messages.ClearPermsOwnerOnly,
        status: CustomCommandStatus.Failure
      }
      const playerLandData = land.members.find(v => v.id === player.persistentId && land.owner?.id !== player.persistentId) as LandMember;
      if(!(playerLandData?.bits & Bits.permissionTrust) || !playerLandData) return {
        message: messages.NoPermissionTrust.replace("{0}", `${land?.owner?.name}`),
        status: CustomCommandStatus.Failure
      }
      if(land.members.some(v => v.name === targetPlayerName && v.bits & Bits.permissionTrust)) return {
        message: messages.CantGrantThatPermission,
        status: CustomCommandStatus.Failure
      }
    }
    
    if(s) {
      let sub: LandSubdivision = land.subdivisions.find(d => (
        s.data.bounds.lx === d.bounds.lx &&
        s.data.bounds.rx === d.bounds.rx &&
        s.data.bounds.lz === d.bounds.lz &&
        s.data.bounds.rz === d.bounds.rz
      )) as LandSubdivision;
      Utils.changePermissions(sub, targetPlayerName, "untrust", targetPlayerInfo?.id);
    } else {
      Utils.changePermissions(land, targetPlayerName, "untrust", targetPlayerInfo?.id);
    }
    lands = lands.map(l => l.id === land.id ? land : l);
  } else {
    lands = lands.filter(v => v.owner?.id === player.persistentId);
    for (let land of lands) {
      land.members = land.members || [];
      Utils.changePermissions(land, targetPlayerName, "untrust", targetPlayerInfo?.id);
    }
  }
  
  let message: string;
  if(c?.id && ["all", "public", "everyone"].includes(targetPlayerName.toLowerCase())) {
    message = `§a${messages.ClearPermissionsOneClaim}`
  } else if(c?.id && !["all", "public", "everyone"].includes(targetPlayerName.toLowerCase())) {
    message = `§a${messages.UntrustIndividualSingleClaim.replace("{0}", targetPlayerName)}`
  } else if(!c?.id && ["all", "public", "everyone"].includes(targetPlayerName.toLowerCase())) {
    message = `§a${messages.UntrustEveryoneAllClaims}`
  } else {
    message = `§a${messages.UntrustIndividualAllClaims.replace("{0}", targetPlayerName)}`
  }
  
  Database.store("landlocker:claims", lands);
  return {
    message: message,
    status: CustomCommandStatus.Success
  }
})