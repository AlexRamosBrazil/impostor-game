import { getGameSnapshot, getLobbyByCode, getPlayerSession } from "@/lib/repositories/rooms";

export async function buildLobbyRealtimePayload(code: string, sessionToken?: string) {
  const [lobby, currentSession] = await Promise.all([
    getLobbyByCode(code),
    getPlayerSession(sessionToken),
  ]);

  if (!lobby) {
    return {
      roomFound: false,
      room: null,
      players: [],
      history: [],
      currentPlayer: null,
      canStart: false,
    };
  }

  const currentPlayer =
    currentSession && currentSession.room_id === lobby.room.id ? currentSession : null;

  const isCurrentHost = currentPlayer
    ? currentPlayer.player_id === lobby.room.hostPlayerId
    : false;
  const activePlayers = lobby.players.filter((player) => !player.isEliminated).length;

  return {
    roomFound: true,
    room: lobby.room,
    players: lobby.players,
    history: lobby.history,
    currentPlayer: currentPlayer
      ? {
          id: currentPlayer.player_id,
          nickname: currentPlayer.nickname,
          isHost: isCurrentHost,
        }
      : null,
    canStart:
      isCurrentHost &&
      activePlayers >= 3 &&
      activePlayers > lobby.room.settings.impostorCount &&
      lobby.room.phase === "lobby",
  };
}

export async function buildPlayRealtimePayload(code: string, sessionToken?: string) {
  const snapshot = await getGameSnapshot(sessionToken, code);

  if (!snapshot) {
    return {
      roomFound: false,
      snapshot: undefined,
    };
  }

  return {
    roomFound: true,
    snapshot,
  };
}
