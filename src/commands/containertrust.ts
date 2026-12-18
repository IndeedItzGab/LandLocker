import { system, Player, CustomCommandStatus, CustomCommandParamType } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, LandPlayerProperties, LandMember, Bits, LandSubdivision } from "../utilities/Utils.js";

const commandInformation = {
  name: "containertrust",
  description: "Gives a player permission to use your buttons, levers, beds, crafting gear, containers, and animals.",
  aliases: ["ct"],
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

  const isAdmin: boolean = player.playerPermissionLevel == 2;
  const c: LandInformation | null = Utils.isLand(player);
  const s: any = Utils.isSubLand(player);
  const isOwner: boolean = c?.owner?.id === player.persistentId || (!c?.owner && isAdmin);
  const targetPlayerInfo: LandPlayerProperties = Database.fetch("landlocker:players", true).find((data: LandPlayerProperties) => data.name === targetPlayerName)
  let lands: LandInformation[] | null = Database.fetch("landlocker:claims", true) as LandInformation[];

  if(isOwner && !c ) return {
    message: messages.GrantPermissionNoClaim,
    status: CustomCommandStatus.Failure
  }
  if(!["all", "public", "everyone"].includes(targetPlayerName.toLowerCase()) && !targetPlayerInfo) return {
    message: messages.PlayerNotFound2,
    status: CustomCommandStatus.Failure
  }
  
  
  
  if (c?.id) {
    let land: LandInformation = lands.find(v => v.id === c.id) as LandInformation;
    land.members = land.members || [];
    
    if(!isOwner && (!isAdmin || !player.getDynamicProperty("landlocker:ignoringClaims"))) {
      const playerLandData = land.members.find(v => v.id === player.persistentId && land.id !== player.persistentId) as LandMember;
      if(!(playerLandData.bits & Bits.permissionTrust) || !playerLandData) return {
        message: messages.NoPermissionTrust.replace("{0}", `${land.owner?.name}`),
        status: CustomCommandStatus.Failure
      }
      if(!(playerLandData.bits & Bits.containerTrust)) return {
        message: messages.CantGrantThatPermission,
        status: CustomCommandStatus.Failure
      }
    }
    
    if(s) {
      let sub: LandSubdivision= land.subdivisions.find(d => (
        s.data.bounds.lx === d.bounds.lx &&
        s.data.bounds.rx === d.bounds.rx &&
        s.data.bounds.lz === d.bounds.lz &&
        s.data.bounds.rz === d.bounds.rz
      )) as LandSubdivision
      Utils.changePermissions(sub, targetPlayerName, "containerTrust", targetPlayerInfo?.id);
    } else {
      Utils.changePermissions(land, targetPlayerName, "containerTrust", targetPlayerInfo?.id);
    }
    lands = lands.map(l => l.id === land.id ? land : l);
  } else {
   for (let land of lands.filter(data => data.owner?.id === player.persistentId)) {
      land.members = land.members || [];
      Utils.changePermissions(land, targetPlayerName, "containerTrust", targetPlayerInfo?.id);
    }
  }
  
  const who: string = ["all", "public", "everyone"].includes(targetPlayerName.toLowerCase()) ? messages.CollectivePublic : targetPlayerName
  const permissionType: string = messages.ContainersPermission
  const where: string = c?.id ? messages.LocationCurrentClaim : messages.LocationAllClaims
  Database.store("landlocker:claims", lands);
  return {
    message: "§a" + messages.GrantPermissionConfirmation.replace("{0}", who).replace("{1}", permissionType).replace("{2}", where),
    status: CustomCommandStatus.Success
  }
})