import { Player } from "@minecraft/server"
import { ModalFormData } from "@minecraft/server-ui"
import { Database } from "../../utilities/DatabaseHandler.js"

const toNum = (val: any, fallback: number) => {
  return isNaN(val) ? fallback : val;
};

export function SettingCommands(player: Player) {
  let setting = Database.fetch("landlocker:setting")
  let commands = setting.commands
  const form = new ModalFormData()
  .title("§l§eCommands")
  .label("This section is about slash commands configurations.")
  .textField("§lCooldown\n§r§iThis is the cooldown of each commands (per seconds).", `${commands["cooldown"]}`)
  .submitButton("Confirm")

  form.show(player).then(res => {
    if(res.canceled || !res.formValues) return;

    // Value Validation
    if(isNaN(res.formValues[1] as number))
      return player.sendMessage(`§cYour changed was not saved because of an invalid value.`);
  
    setting = {
      ...setting,
      commands: {
        ...setting.commands,
        cooldown: toNum(res.formValues[1], commands["cooldown"])
      }
    };

    player.sendMessage(`§aYour changes have been saved.`);
    Database.store("landlocker:setting", setting);
  })
}