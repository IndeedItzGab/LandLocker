import { world, Player } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Bits, Utils, LandInformation, LandSubdivision, LandMember, LandLockerSettings } from "../utilities/Utils.js";

world.beforeEvents.playerBreakBlock.subscribe((e) => {
  permissionCheck(e, "break");
})

world.beforeEvents.playerPlaceBlock.subscribe((e) => {
  permissionCheck(e, "place");
})

world.beforeEvents.playerInteractWithBlock.subscribe((e) => {
  permissionCheck(e, "interact");
})

world.beforeEvents.playerInteractWithEntity.subscribe((e) => {
  permissionCheck(e, "interact");
})

world.beforeEvents.itemUse.subscribe((e) => {
  permissionCheck(e, "interact");
})

world.beforeEvents.entityHurt.subscribe((e) => {
  if(e.hurtEntity?.typeId === "minecraft:player" ||
    e.damageSource?.damagingEntity?.typeId !== "minecraft:player") return;
  permissionCheck(e, "entityDamage")
})

// This handle the process for checking if player can/can't do a certain event.
function permissionCheck(data: any, eventType: string) {
  const player: Player = data.player || data.damageSource?.damagingEntity || data.source;
  const blockEntity = data.block || data.target || data.hurtEntity || data.source;
  const isAdmin = player.playerPermissionLevel === 2;
  
  const c = Utils.isLand(blockEntity);
  const s = Utils.isSubLand(blockEntity);
  const land = c;
 
  if(!land ||
  land.owner?.id === player.persistentId ||
  (!land.owner && isAdmin) ||
  (player.hasTag("landlocker:ignoringClaims") && isAdmin)) return;

  let dataToCheck: LandInformation | LandSubdivision = s ? s.data : c;
  const permissions: number = dataToCheck.members.find((v: LandMember) => v.id === player.persistentId)?.bits ?? 0;
  const ownerName: string = !land.owner ? messages.OwnerNameForAdminClaims : land.owner.name
  const publicPermissions = dataToCheck.bits;
  const accessTrust: boolean = (permissions & Bits.accessTrust) !== 0;
  const containerTrust: boolean = (permissions & Bits.containerTrust) !== 0;
  const fullTrust: boolean = (permissions & Bits.fullTrust) !== 0;
  const setting: LandLockerSettings = Database.fetch("landlocker:setting") as LandLockerSettings;
  
  if(fullTrust || publicPermissions & Bits.fullTrust) return;
  
  
  switch(eventType) {
    case "interact":
      const isAllowed = (accessTrust ||(publicPermissions & Bits.accessTrust) !== 0);
      if(containerTrust || publicPermissions & Bits.containerTrust) return;

      if(data.block && isAllowed && !["button", "lever", "bed", "door", "cart", "boat", "crafting_table", "smithing_table"].some(v => blockEntity.typeId.includes(v))) {
        player.sendMessage(`§c${messages.NoAccessPermission.replace("{0}", ownerName)}`)
        data.cancel = true;
      } else if (!isAllowed && data.itemStack?.typeId === "minecraft:ender_pearl" && setting.claims["enderPearlsRequireAccessTrust"]) {
        player.sendMessage(`§c${messages.NoAccessPermission.replace("{0}", ownerName)}`)
        data.cancel = true;
      } else if(!isAllowed && ["cart", "boat"].some(v => blockEntity.typeId.includes(v))) {
        player.sendMessage(`§c${messages.NotYourPet.replace("{0}", ownerName)}`)
        data.cancel = true;
      }
      break;
    case "break":
      if((containerTrust || publicPermissions & Bits.containerTrust) && (blockEntity.hasTag("minecraft:crop") || ["minecraft:pumpkin_stem", "minecraft:melon_stem"].some(v => blockEntity.typeId.includes(v)))) return;
      data.cancel = true
      player.sendMessage(`§c${messages.NoBuildPermission.replace("{0}", ownerName)}`)
      break;
    case "place":
      if((containerTrust || publicPermissions & Bits.containerTrust) && (data.permutationToPlace.hasTag("minecraft:crop") || ["minecraft:pumpkin_stem", "minecraft:melon_stem"].some(v => data.permutationToPlace?.type.id.includes(v)))) return;
      data.cancel = true
      player.sendMessage(`§c${messages.NoBuildPermission.replace("{0}", ownerName)}`)
      break;
    case "entityDamage":
      if(!setting.claims["protectCreatures"]) return;
      data.cancel = true
      player.sendMessage(`§c${messages.NoDamageClaimedEntity.replace("{0}", ownerName)}`)
      break;
  }
}