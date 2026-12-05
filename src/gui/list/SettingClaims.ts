import { Player } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";
import { Database } from "../../utilities/DatabaseHandler.js";
import { LandLockerSettings } from "../../utilities/Utils.js";

const toNum = (val: any, fallback: number) => {
  return isNaN(val) ? fallback : val;
};

export function SettingClaims(player: Player) {
  let setting: LandLockerSettings = Database.fetch("landlocker:setting") as LandLockerSettings;
  const claims = setting.claims;
  const form = new ModalFormData()
  .title("§l§eClaims")
  .label("This section is about land claims configurations.")
  .toggle("Protect Creatures", {defaultValue: claims["protectCreatures"]})
  .toggle("Ender pearl required Access Trust", {defaultValue: claims["enderPearlsRequireAccessTrust"]})
  .textField("Initial Blocks", `${claims["initialBlocks"]}`)
  .textField("Claim blocks per hour", `${claims["claimBlocksAccruedPerHour"]}`)
  .textField("Accrued idle threshold", `${claims["accruedIdleThreshold"]}`)
  .textField("Maximum accrued claim blocks", `${claims["maxAccruedClaimBlocks"]}`)
  .textField("Default claim radius", `${claims["automaticNewPlayerClaimsRadius"]}`)
  .textField("Minimum claim size", `${claims["minSize"]}`)
  .textField("Minimum claim wide", `${claims["minWide"]}`)
  .textField("Investigation Tool", `${claims["investigationTool"]}`)
  .textField("Modification Tool", `${claims["modificationTool"]}`)
  .submitButton("Confirm")

  form.show(player).then(res => {
    if(res.canceled || !res.formValues) return;

    // Value Validation
    if (res.formValues.slice(3, 10).some(val => typeof val !== 'number' || isNaN(val))) 
      return player.sendMessage(`§cYour changed was not saved because of an invalid value.`);
    
    setting = {
      ...setting,
      claims: {
        ...setting.claims,
        protectCreatures: res.formValues[1] as boolean,
        enderPearlsRequireAccessTrust: res.formValues[2] as boolean,
        initialBlocks: toNum(res.formValues[3], claims["initialBlocks"]),
        claimBlocksAccruedPerHour: toNum(res.formValues[4], claims["claimBlocksAccruedPerHour"]),
        accruedIdleThreshold: toNum(res.formValues[5], claims["accruedIdleThreshold"]),
        maxAccruedClaimBlocks: toNum(res.formValues[6], claims["maxAccruedClaimBlocks"]),
        automaticNewPlayerClaimsRadius: toNum(res.formValues[7], claims["automaticNewPlayerClaimsRadius"]),
        minSize: toNum(res.formValues[8], claims["minSize"]),
        minWide: toNum(res.formValues[9], claims["minWide"]),
        investigationTool: res.formValues[10] as string || claims["investigationTool"],
        modificationTool: res.formValues[11] as string || claims["modificationTool"],
      },
    };
    player.sendMessage(`§aYour changes have been saved.`);
    Database.store("landlocker:setting", setting);
  })
}