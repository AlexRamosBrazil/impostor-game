export function getRoomSocketUrl(roomCode: string, view: "lobby" | "play") {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws?roomCode=${encodeURIComponent(roomCode)}&view=${view}`;
}
