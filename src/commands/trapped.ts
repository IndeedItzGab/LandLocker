import { system, Player, CustomCommandStatus, CustomCommandParamType, world, Dimension } from "@minecraft/server";
import { messages } from "../messages.js";
import { Database } from "../utilities/DatabaseHandler.js";
import { Utils, LandLockerSettings, LandInformation, Bits } from "../utilities/Utils.js";

const commandInformation = {
  name: "trapped",
  description: "Gets a player out of a land claim he’s trapped inside.",
  aliases: [],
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

    const isAdmin: boolean = player.playerPermissionLevel === 2;
    const c: LandInformation | null = Utils.isLand(player);
    const isOwner = c?.owner?.id === player.persistentId;
    
    if(isOwner || !c || c.bits & Bits.fullTrust || c.members.some(m => m.name === player.name.toLowerCase() && m.bits & Bits.fullTrust) || (isAdmin && player.hasTag("landlocker:ignoringClaims"))) return {
      message: messages.NotTrappedHere,
      status: CustomCommandStatus.Failure
    }

    player.sendMessage(`§6${messages.RescuePending}`)
    
    system.runTimeout(() => {
      const dimension: Dimension = world.getDimension("minecraft:overworld");
      player.tryTeleport(world.getDefaultSpawnLocation(), {checkForBlocks: true, dimension: dimension, forceProvidedPositionOnDimensionChange: true});
      system.runTimeout(() => {
        player.tryTeleport({x: world.getDefaultSpawnLocation().x, y: dimension.getTopmostBlock({x: world.getDefaultSpawnLocation().x, z: world.getDefaultSpawnLocation().z})?.y || 0, z: world.getDefaultSpawnLocation().z}, {dimension: dimension});
      }, 1*20)
    }, 10*20)

  return {
    status: CustomCommandStatus.Success
  }
})