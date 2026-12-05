import { Player, system, world, Vector3 } from "@minecraft/server";
import { Database } from "./DatabaseHandler.js";
import { LandLockerSettings } from "./Utils.js";

interface IdleData {
  pos: Vector3;
  view: Vector3;
  ticks: number;
}

const idleTracker = new Map<string, IdleData>();
system.runInterval(() => {
  for (const player of world.getPlayers()) {
    const id: string = player.id;
    const pos: Vector3 = player.location;
    const view: Vector3 = player.getViewDirection();

    const prev: IdleData | undefined = idleTracker.get(id);
    if (!prev) {
      idleTracker.set(id, { pos, view, ticks: 0 });
      continue;
    }

    const samePos: boolean =
      Math.floor(pos.x) === Math.floor(prev.pos?.x) &&
      Math.floor(pos.y) === Math.floor(prev.pos?.y) &&
      Math.floor(pos.z) === Math.floor(prev.pos?.z);
    
    const sameView: boolean =
      Math.floor(view.x) === Math.floor(prev.view?.x) &&
      Math.floor(view.y) === Math.floor(prev.view?.y) &&
      Math.floor(view.z) === Math.floor(prev.view?.z)


    const newTicks: number = samePos || sameView ? prev.ticks + 1 : 0;
    idleTracker.set(id, { pos, view, ticks: newTicks });
  }
}, 1);

declare module "@minecraft/server" {
  interface Player {
    isIdle(): boolean;
  }
}

Player.prototype.isIdle = function (): boolean {
  const setting = Database.fetch("landlocker:setting") as LandLockerSettings | null;
  if (!setting) return false;
  
  const idleThreshold: number = setting.claims["accruedIdleThreshold"] * 20;
  const tracked = idleTracker.get(this.id);
  return tracked ? tracked.ticks >= idleThreshold : false;
};