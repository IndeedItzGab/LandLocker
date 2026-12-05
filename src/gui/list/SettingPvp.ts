import { Player } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui"
import { Database } from "../../utilities/DatabaseHandler.js"

const toNum = (val: any, fallback: number) => {
  return isNaN(val) ? fallback : val;
};

export function SettingPvp(player: Player) {
  let setting = Database.fetch("landlocker:setting");
  let pvp = setting.pvp;
  const form = new ModalFormData()
  .title("§l§eCombat")
  .label("This section is about combat configuration")
  .textField("§lCombat Timeout\n§r§iThis is used to avoid protecting players while they are in combat (per seconds).", `${pvp["combatTimeoutSeconds"]}`)
  .toggle("§lProtect Empty-Handed Players\n§r§iThis is used to protect players with no single items in their inventory", {defaultValue: pvp.protectPlayersInLandClaims["protectEmptyInventories"]})
  .toggle("§lProtect Players in basic claims\n§r§iThis is used to protect players from all basic claims.", {defaultValue: pvp.protectPlayersInLandClaims["playerOwnedClaims"]})
  .toggle("§lProtect Players in admin claims\n§r§iThis is used to protect players from all admin claims.", {defaultValue: pvp.protectPlayersInLandClaims["administrativeClaims"]})
  .submitButton("Confirm")

  form.show(player).then(res => {
    if(res.canceled || !res.formValues) return;

    // Value Validation
    if(isNaN(res.formValues[1] as number))
      return player.sendMessage(`§cYour changed was not saved because of an invalid value.`)
    
    
    setting = {
      ...setting,
      pvp: {
        ...setting.pvp,
        combatTimeoutSeconds: toNum(res.formValues[1], pvp["combatTimeoutSeconds"]),
        protectEmptyInventories: res.formValues[2],
        protectPlayersInLandClaims: {
          playerOwnedClaims: res.formValues[3],
          administrativeClaims: res.formValues[4]
        }
      }
    }
    player.sendMessage(`§aYour changes have been saved.`)
    Database.store("landlocker:setting", setting)
  })
}