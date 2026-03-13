import { EventEmitter } from "events";

if (!globalThis.__impostorRealtimeHub) {
  globalThis.__impostorRealtimeHub = new EventEmitter({ captureRejections: false });
}

export const realtimeHub = globalThis.__impostorRealtimeHub;

export function publishRoomUpdate(roomCode) {
  realtimeHub.emit("room:update", roomCode);
}
