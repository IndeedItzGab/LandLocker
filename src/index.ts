
// import "./commands/Handler.js";
// import "./events/Handler.js";
// import "./live/Handler.js";

import { system, world } from "@minecraft/server";
import "./utilities/Prototypes.js";
import { commands } from "./utilities/Utils.js";

// Commands
import "./commands/claim.js";
import "./commands/abandonclaim.js";
import "./commands/abandonallclaims.js";
import "./commands/claimlist.js";
import "./commands/basicclaims.js";
import "./commands/subdivideclaims.js";
import "./commands/trapped.js";
import "./commands/claimexplosion.js";
import "./commands/trust.js";
import "./commands/untrust.js"; 
import "./commands/accesstrust.js";
import "./commands/containertrust.js";
import "./commands/permissiontrust.js";
import "./commands/trustlist.js";

// Administrative Commands
import "./commands/administrative/adjustbonusclaimblocks.js";
import "./commands/administrative/adminclaims.js";
import "./commands/administrative/adminclaimslist.js";
import "./commands/administrative/deletealladminclaims.js";
import "./commands/administrative/deleteallclaims.js";
import "./commands/administrative/deleteclaim.js";
import "./commands/administrative/ignoreclaims.js";
import "./commands/administrative/setaccruedclaimblocks.js";
import "./commands/administrative/transferclaim.js";

// Events
import "./events/AutoDisableExplosion.js";
import "./events/AutoUpdate.js";
import "./events/ClaimInspection.js";
import "./events/ClaimResize.js";
import "./events/ClaimWithTool.js";
import "./events/CombatPrevention.js";
import "./events/EmptyInventoryValidation.js";
import "./events/InitiialProvider.js";
import "./events/PermissionValidation.js";
import "./events/PlayerValidation.js";
import "./events/PreventExplosion.js";
import "./events/ShowSetting.js";
import "./events/TrappedValidation.js";
import "./events/Visualization.js"

// Streams
import "./stream/AccruedClaimBlocks.js";


system.beforeEvents.watchdogTerminate.subscribe((event) => {
	event.cancel = true;
	world.sendMessage(`§r[§dRealm§r] §f${new Date()} |§4 A Watchdog Exception has been detected and has been cancelled successfully. Reason: §c${event.terminateReason}`);
});

system.beforeEvents.startup.subscribe((init) => {
  for(const command of commands) {
    init.customCommandRegistry.registerCommand(command.customCommand, command.callback)
  }
})

console.info(`LandLocker has started.`);