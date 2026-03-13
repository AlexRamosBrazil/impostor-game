import { db } from "@/lib/db";
import { categories } from "@/data/categories";
import { generateRoomCode } from "@/lib/room-code";
import { generateSessionToken } from "@/lib/session";

type CreateRoomInput = {
  nickname: string;
  discussionDurationSeconds: number;
  revealDurationSeconds: number;
  votingDurationSeconds: number;
  maxRounds: number;
  impostorCount: number;
  enabledCategoryIds: string[];
};

type CreateRoomResult = {
  roomCode: string;
  sessionToken: string;
};

type JoinRoomInput = {
  code: string;
  nickname: string;
};

type UpdateRoomSettingsInput = {
  discussionDurationSeconds: number;
  revealDurationSeconds: number;
  votingDurationSeconds: number;
  maxRounds: number;
  impostorCount: number;
  enabledCategoryIds: string[];
};

type RoomSettings = {
  enabledCategoryIds: string[];
  revealDurationSeconds: number;
  discussionDurationSeconds: number;
  votingDurationSeconds: number;
  maxRounds: number;
  impostorCount: number;
};

export type LobbyPlayer = {
  id: string;
  nickname: string;
  isHost: boolean;
  isConnected: boolean;
  isEliminated: boolean;
};

export type LobbySnapshot = {
  room: {
    id: string;
    code: string;
    phase: string;
    hostPlayerId: string | null;
    settings: RoomSettings;
  };
  players: LobbyPlayer[];
  history: MatchHistoryEntry[];
};

export type PlayerSession = {
  player_id: string;
  room_id: string;
  nickname: string;
};

export type RoundVoteSummary = {
  playerId: string;
  nickname: string;
  votes: number;
};

export type MatchHistoryEntry = {
  id: string;
  roomCode: string;
  startedAt: string;
  endedAt: string;
  winner: "players" | "impostor" | null;
  winnerReason: string | null;
  totalRounds: number;
  categoryName: string | null;
  secretWord: string | null;
};

export type GameSnapshot = {
  roomCode: string;
  roomPhase: string;
  roundNumber: number | null;
  role: "civil" | "impostor" | null;
  categoryName: string | null;
  secretWord: string | null;
  revealDurationSeconds: number;
  discussionDurationSeconds: number;
  votingDurationSeconds: number;
  revealEndsAt: string | null;
  discussionEndsAt: string | null;
  votingEndsAt: string | null;
  resultEndsAt: string | null;
  activePlayers: Array<{ id: string; nickname: string }>;
  voteSubmitted: boolean;
  roundPhase: "reveal" | "discussion" | "voting" | "result" | null;
  currentPlayerId: string | null;
  currentPlayerNickname: string | null;
  currentPlayerEliminated: boolean;
  winner: "players" | "impostor" | null;
  winnerReason: string | null;
  impostorGuesses: Array<{ playerId: string; nickname: string; guess: string | null }>;
  eliminatedPlayerId: string | null;
  eliminatedPlayerNickname: string | null;
  voteSummary: RoundVoteSummary[];
  impostorGuess: string | null;
  canVote: boolean;
  maxRounds: number;
  isHost: boolean;
  roomSettings: RoomSettings;
};

type ActiveRound = {
  id: string;
  room_id: string;
  round_number: number;
  phase: "reveal" | "discussion" | "voting" | "result";
  category_id: string;
  secret_word: string;
  reveal_ends_at: Date | null;
  discussion_ends_at: Date | null;
  voting_ends_at: Date | null;
  result_ends_at: Date | null;
  impostor_guess: string | null;
  eliminated_player_id: string | null;
  winner: "players" | "impostor" | null;
  result_payload: {
    winnerReason?: string;
    voteSummary?: RoundVoteSummary[];
    eliminatedPlayerNickname?: string | null;
    impostorGuesses?: Array<{ playerId: string; nickname: string; guess: string | null }>;
  } | null;
};

function pickRandomItem<T>(items: T[]) {
  const index = Math.floor(Math.random() * items.length);
  return items[index];
}

function normalizeWord(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function shuffleItems<T>(items: T[]) {
  const next = [...items];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }

  return next;
}

function coerceSettings(raw: Partial<RoomSettings> | null | undefined): RoomSettings {
  return {
    enabledCategoryIds: raw?.enabledCategoryIds ?? categories.map((category) => category.id),
    revealDurationSeconds: raw?.revealDurationSeconds ?? 8,
    discussionDurationSeconds: raw?.discussionDurationSeconds ?? 180,
    votingDurationSeconds: raw?.votingDurationSeconds ?? 45,
    maxRounds: raw?.maxRounds ?? 5,
    impostorCount: raw?.impostorCount ?? 1,
  };
}

function sanitizeRoomSettings(input: UpdateRoomSettingsInput): RoomSettings {
  const validCategoryIds = new Set(categories.map((category) => category.id));
  const enabledCategoryIds = input.enabledCategoryIds.filter((id) => validCategoryIds.has(id));

  if (!enabledCategoryIds.length) {
    throw new Error("Selecione pelo menos uma categoria para o sorteio.");
  }

  if (input.revealDurationSeconds < 3 || input.revealDurationSeconds > 15) {
    throw new Error("O tempo de exibicao do papel deve ficar entre 3 e 15 segundos.");
  }

  if (input.discussionDurationSeconds < 30 || input.discussionDurationSeconds > 300) {
    throw new Error("O tempo de discussao deve ficar entre 30 e 300 segundos.");
  }

  if (input.votingDurationSeconds < 15 || input.votingDurationSeconds > 120) {
    throw new Error("O tempo de votacao deve ficar entre 15 e 120 segundos.");
  }

  if (input.maxRounds < 1 || input.maxRounds > 10) {
    throw new Error("O limite de rodadas deve ficar entre 1 e 10.");
  }

  if (input.impostorCount < 1 || input.impostorCount > 3) {
    throw new Error("A quantidade de impostores deve ficar entre 1 e 3.");
  }

  return {
    enabledCategoryIds,
    revealDurationSeconds: input.revealDurationSeconds,
    discussionDurationSeconds: input.discussionDurationSeconds,
    votingDurationSeconds: input.votingDurationSeconds,
    maxRounds: input.maxRounds,
    impostorCount: input.impostorCount,
  };
}

async function getRoomByCode(code: string) {
  const result = await db.query<{
    id: string;
    code: string;
    phase: string;
    host_player_id: string | null;
    settings: RoomSettings;
  }>(
    `
      select id, code, phase, host_player_id, settings
      from rooms
      where code = $1
      limit 1
    `,
    [code],
  );

  if (!result.rowCount) {
    return null;
  }

  const row = result.rows[0];

  return {
    id: row.id,
    code: row.code,
    phase: row.phase,
    hostPlayerId: row.host_player_id,
    settings: coerceSettings(row.settings),
  };
}

async function getRoomHistory(roomId: string, roomCode: string) {
  const result = await db.query<{
    id: string;
    started_at: Date;
    ended_at: Date;
    winner: "players" | "impostor" | null;
    winner_reason: string | null;
    total_rounds: number;
    category_id: string | null;
    secret_word: string | null;
  }>(
    `
      select
        id,
        started_at,
        ended_at,
        winner,
        winner_reason,
        total_rounds,
        category_id,
        secret_word
      from match_history
      where room_id = $1
      order by ended_at desc
      limit 8
    `,
    [roomId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    roomCode,
    startedAt: row.started_at.toISOString(),
    endedAt: row.ended_at.toISOString(),
    winner: row.winner,
    winnerReason: row.winner_reason,
    totalRounds: row.total_rounds,
    categoryName:
      categories.find((category) => category.id === row.category_id)?.name ?? row.category_id,
    secretWord: row.secret_word,
  }));
}

async function getLatestRound(client: { query: typeof db.query }, roomId: string) {
  const result = await client.query<ActiveRound>(
    `
      select
        id,
        room_id,
        round_number,
        phase,
        category_id,
        secret_word,
        reveal_ends_at,
        discussion_ends_at,
        voting_ends_at,
        result_ends_at,
        impostor_guess,
        eliminated_player_id,
        winner,
        result_payload
      from rounds
      where room_id = $1
      order by round_number desc
      limit 1
    `,
    [roomId],
  );

  return result.rows[0] ?? null;
}

async function archiveCurrentMatch(
  client: { query: typeof db.query },
  room: Awaited<ReturnType<typeof getRoomByCode>>,
) {
  if (!room) {
    return;
  }

  const roundsResult = await client.query<{
    id: string;
    round_number: number;
    category_id: string;
    secret_word: string;
    eliminated_player_id: string | null;
    winner: "players" | "impostor" | null;
    result_payload: {
      winnerReason?: string;
      voteSummary?: RoundVoteSummary[];
      impostorGuesses?: Array<{ playerId: string; nickname: string; guess: string | null }>;
    } | null;
  }>(
    `
      select id, round_number, category_id, secret_word, eliminated_player_id, winner, result_payload
      from rounds
      where room_id = $1
      order by round_number asc
    `,
    [room.id],
  );

  if (!roundsResult.rowCount) {
    return;
  }

  const latestRound = roundsResult.rows[roundsResult.rows.length - 1];
  const historyInsert = await client.query<{ id: string }>(
    `
      insert into match_history (
        room_id,
        room_code,
        started_at,
        ended_at,
        winner,
        winner_reason,
        total_rounds,
        category_id,
        secret_word,
        settings
      )
      values (
        $1,
        $2,
        (
          select min(created_at)
          from rounds
          where room_id = $1
        ),
        now(),
        $3,
        $4,
        $5,
        $6,
        $7,
        $8::jsonb
      )
      returning id
    `,
    [
      room.id,
      room.code,
      latestRound.winner,
      latestRound.result_payload?.winnerReason ?? null,
      latestRound.round_number,
      latestRound.category_id,
      latestRound.secret_word,
      JSON.stringify(room.settings),
    ],
  );

  const historyId = historyInsert.rows[0].id;

  for (const round of roundsResult.rows) {
    await client.query(
      `
        insert into match_round_history (
          match_history_id,
          round_number,
          category_id,
          secret_word,
          eliminated_player_id,
          winner,
          vote_summary,
          impostor_guesses
        )
        values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)
      `,
      [
        historyId,
        round.round_number,
        round.category_id,
        round.secret_word,
        round.eliminated_player_id,
        round.winner,
        JSON.stringify(round.result_payload?.voteSummary ?? []),
        JSON.stringify(round.result_payload?.impostorGuesses ?? []),
      ],
    );
  }
}

async function createRoundForRoom(
  client: { query: typeof db.query },
  roomId: string,
  carryOverRound?: ActiveRound | null,
) {
  const roomResult = await client.query<{
    settings: RoomSettings;
  }>(`select settings from rooms where id = $1`, [roomId]);

  const settings = coerceSettings(roomResult.rows[0]?.settings);

  const playersResult = await client.query<{ id: string }>(
    `
      select id
      from room_players
      where room_id = $1
        and is_eliminated = false
      order by created_at asc
    `,
    [roomId],
  );

  const activePlayerIds = playersResult.rows.map((player) => player.id);

  if (activePlayerIds.length < 2) {
    throw new Error("Nao ha jogadores suficientes para iniciar uma nova rodada.");
  }

  let selectedCategory = categories[0];
  let selectedWord = categories[0].words[0];
  let impostorPlayerIds = shuffleItems(activePlayerIds).slice(
    0,
    Math.min(settings.impostorCount, Math.max(activePlayerIds.length - 1, 1)),
  );

  if (carryOverRound) {
    const previousCategory =
      categories.find((category) => category.id === carryOverRound.category_id) ?? categories[0];
    selectedCategory = previousCategory;
    selectedWord = carryOverRound.secret_word;

    const previousImpostorResult = await client.query<{ player_id: string }>(
      `
        select player_id
        from round_roles
        where round_id = $1
          and role = 'impostor'
      `,
      [carryOverRound.id],
    );

    const previousImpostorPlayerIds = previousImpostorResult.rows
      .map((row) => row.player_id)
      .filter((playerId) => activePlayerIds.includes(playerId));

    if (previousImpostorPlayerIds.length) {
      impostorPlayerIds = previousImpostorPlayerIds;
    }
  } else {
    const enabledCategories =
      settings.enabledCategoryIds.length > 0
        ? categories.filter((category) => settings.enabledCategoryIds.includes(category.id))
        : categories;
    const selectableCategories =
      enabledCategories.length > 0 ? enabledCategories : categories;
    selectedCategory = pickRandomItem(selectableCategories);
    selectedWord = pickRandomItem(selectedCategory.words);
  }

  const nextRoundResult = await client.query<{ round_number: number }>(
    `
      select coalesce(max(round_number), 0) + 1 as round_number
      from rounds
      where room_id = $1
    `,
    [roomId],
  );

  const roundNumber = nextRoundResult.rows[0].round_number;

  const revealSeconds =
    roundNumber > 1 ? Math.min(settings.revealDurationSeconds, 3) : settings.revealDurationSeconds;

  const roundInsert = await client.query<{ id: string }>(
    `
      insert into rounds (
        room_id,
        round_number,
        phase,
        category_id,
        secret_word,
        reveal_ends_at,
        discussion_ends_at,
        voting_ends_at
      )
      values (
        $1,
        $2,
        'reveal',
        $3,
        $4,
        now() + ($5 * interval '1 second'),
        now() + (($5 + $6) * interval '1 second'),
        now() + (($5 + $6 + $7) * interval '1 second')
      )
      returning id
    `,
    [
      roomId,
      roundNumber,
      selectedCategory.id,
      selectedWord,
      revealSeconds,
      settings.discussionDurationSeconds,
      settings.votingDurationSeconds,
    ],
  );

  const roundId = roundInsert.rows[0].id;

  for (const playerId of activePlayerIds) {
    const role = impostorPlayerIds.includes(playerId) ? "impostor" : "civil";
    const secretWord = role === "impostor" ? null : selectedWord;

    await client.query(
      `
        insert into round_roles (round_id, player_id, role, category_id, secret_word)
        values ($1, $2, $3, $4, $5)
      `,
      [roundId, playerId, role, selectedCategory.id, secretWord],
    );
  }

  await client.query(`update rooms set phase = 'reveal' where id = $1`, [roomId]);
}

async function finalizeVoting(client: { query: typeof db.query }, room: Awaited<ReturnType<typeof getRoomByCode>>, round: ActiveRound) {
  if (!room) {
    return;
  }

  const settings = room.settings;

  const rolesResult = await client.query<{
    player_id: string;
    role: "civil" | "impostor";
  }>(
    `
      select player_id, role
      from round_roles
      where round_id = $1
    `,
    [round.id],
  );

  const playersInRound = rolesResult.rows;
  const totalVoters = playersInRound.length;
  const impostorPlayerIds = playersInRound
    .filter((role) => role.role === "impostor")
    .map((role) => role.player_id);

  const votesResult = await client.query<{
    voter_player_id: string;
    target_player_id: string | null;
    word_guess: string | null;
    is_blank: boolean;
  }>(
    `
      select voter_player_id, target_player_id, word_guess, is_blank
      from votes
      where round_id = $1
    `,
    [round.id],
  );

  const nicknameRows = await client.query<{
    id: string;
    nickname: string;
  }>(
    `
      select id, nickname
      from room_players
      where room_id = $1
    `,
    [room.id],
  );

  const nicknameMap = new Map(nicknameRows.rows.map((row) => [row.id, row.nickname]));

  const voteMap = new Map<string, number>();

  votesResult.rows.forEach((vote) => {
    if (!vote.is_blank && vote.target_player_id) {
      voteMap.set(vote.target_player_id, (voteMap.get(vote.target_player_id) ?? 0) + 1);
    }
  });

  const voteSummary: RoundVoteSummary[] = playersInRound.map((player) => ({
    playerId: player.player_id,
    nickname: nicknameMap.get(player.player_id) ?? "Jogador",
    votes: voteMap.get(player.player_id) ?? 0,
  }));

  let eliminatedPlayerId: string | null = null;
  const sortedVotes = [...voteMap.entries()].sort((a, b) => b[1] - a[1]);
  const majorityVotes = Math.floor(totalVoters / 2) + 1;

  if (
    sortedVotes.length > 0 &&
    sortedVotes[0][1] >= majorityVotes &&
    (sortedVotes.length === 1 || sortedVotes[0][1] > sortedVotes[1][1])
  ) {
    eliminatedPlayerId = sortedVotes[0][0];
    await client.query(`update room_players set is_eliminated = true where id = $1`, [
      eliminatedPlayerId,
    ]);
  }

  const impostorGuesses = impostorPlayerIds.map((playerId) => ({
    playerId,
    nickname: nicknameMap.get(playerId) ?? "Impostor",
    guess:
      votesResult.rows.find((vote) => vote.voter_player_id === playerId)?.word_guess ?? null,
  }));

  let winner: "players" | "impostor" | null = null;
  let winnerReason: string | null = null;

  const activePlayersCountResult = await client.query<{ count: string }>(
    `
      select count(*)::text as count
      from room_players
      where room_id = $1
        and is_eliminated = false
    `,
    [room.id],
  );

  const activeImpostorsCountResult = await client.query<{ count: string }>(
    `
      select count(*)::text as count
      from room_players
      where room_id = $1
        and is_eliminated = false
        and id = any($2::uuid[])
    `,
    [room.id, impostorPlayerIds],
  );

  const activePlayersCount = Number(activePlayersCountResult.rows[0].count);
  const activeImpostorsCount = Number(activeImpostorsCountResult.rows[0].count);
  const impostorWonByGuess = impostorGuesses.some(
    (entry) => normalizeWord(entry.guess) === normalizeWord(round.secret_word),
  );
  const impostorWonByRounds = round.round_number >= settings.maxRounds;
  const impostorWonBySurvival = activePlayersCount <= Math.max(activeImpostorsCount, 1);

  if (activeImpostorsCount === 0) {
    winner = "players";
    winnerReason =
      impostorPlayerIds.length > 1
        ? "Todos os impostores foram eliminados."
        : "O impostor recebeu maioria dos votos e foi eliminado.";
  } else if (impostorWonByGuess) {
    winner = "impostor";
    winnerReason = "Um dos impostores acertou a palavra secreta.";
  } else if (impostorWonByRounds) {
    winner = "impostor";
    winnerReason = "O limite maximo de rodadas foi atingido.";
  } else if (impostorWonBySurvival) {
    winner = "impostor";
    winnerReason = "Restaram participantes em numero igual ao de impostores.";
  }

  const eliminatedPlayerNickname = eliminatedPlayerId
    ? (nicknameMap.get(eliminatedPlayerId) ?? null)
    : null;

  await client.query(
    `
      update rounds
      set
        phase = 'result',
        impostor_guess = $2,
        eliminated_player_id = $3,
        winner = $4,
        result_ends_at = now() + interval '10 seconds',
        result_payload = $5::jsonb
      where id = $1
    `,
    [
      round.id,
      impostorGuesses.map((entry) => entry.guess).filter(Boolean).join(", ") || null,
      eliminatedPlayerId,
      winner,
      JSON.stringify({
        winnerReason,
        voteSummary,
        eliminatedPlayerNickname,
        impostorGuesses,
      }),
    ],
  );

  if (winner) {
    await client.query(`update rooms set phase = 'closed' where id = $1`, [room.id]);
    return;
  }

  await client.query(`update rooms set phase = 'result' where id = $1`, [room.id]);
}

async function syncRoomState(code: string) {
  const client = await db.connect();

  try {
    await client.query("begin");

    const room = await getRoomByCode(code);

    if (!room) {
      await client.query("rollback");
      return null;
    }

    const latestRound = await getLatestRound(client, room.id);

    if (!latestRound) {
      await client.query("commit");
      return room;
    }

    const now = Date.now();

    if (
      latestRound.phase === "reveal" &&
      latestRound.reveal_ends_at &&
      now >= latestRound.reveal_ends_at.getTime()
    ) {
      await client.query(`update rounds set phase = 'discussion' where id = $1`, [latestRound.id]);
      await client.query(`update rooms set phase = 'discussion' where id = $1`, [room.id]);
    }

    if (
      latestRound.phase === "discussion" &&
      latestRound.discussion_ends_at &&
      now >= latestRound.discussion_ends_at.getTime()
    ) {
      await client.query(`update rounds set phase = 'voting' where id = $1`, [latestRound.id]);
      await client.query(`update rooms set phase = 'voting' where id = $1`, [room.id]);
    }

    const refreshedRound = await getLatestRound(client, room.id);

    if (!refreshedRound) {
      await client.query("commit");
      return room;
    }

    if (refreshedRound.phase === "voting") {
      const voteCountResult = await client.query<{ count: string }>(
        `select count(*)::text as count from votes where round_id = $1`,
        [refreshedRound.id],
      );
      const eligiblePlayersResult = await client.query<{ count: string }>(
        `select count(*)::text as count from round_roles where round_id = $1`,
        [refreshedRound.id],
      );

      const totalVotes = Number(voteCountResult.rows[0].count);
      const eligiblePlayers = Number(eligiblePlayersResult.rows[0].count);
      const votingExpired =
        refreshedRound.voting_ends_at && now >= refreshedRound.voting_ends_at.getTime();

      if (votingExpired || totalVotes >= eligiblePlayers) {
        await finalizeVoting(client, room, refreshedRound);
      }
    }

    const latestAfterVoting = await getLatestRound(client, room.id);

    if (
      latestAfterVoting &&
      latestAfterVoting.phase === "result" &&
      !latestAfterVoting.winner &&
      latestAfterVoting.result_ends_at &&
      now >= latestAfterVoting.result_ends_at.getTime()
    ) {
      await createRoundForRoom(client, room.id, latestAfterVoting);
    }

    await client.query("commit");
    return await getRoomByCode(code);
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function createRoomWithHost({
  nickname,
  discussionDurationSeconds,
  revealDurationSeconds,
  votingDurationSeconds,
  maxRounds,
  impostorCount,
  enabledCategoryIds,
}: CreateRoomInput): Promise<CreateRoomResult> {
  const client = await db.connect();
  const settings = sanitizeRoomSettings({
    enabledCategoryIds,
    revealDurationSeconds,
    discussionDurationSeconds,
    votingDurationSeconds,
    maxRounds,
    impostorCount,
  });

  try {
    await client.query("begin");

    let roomCode = "";
    let roomId = "";

    for (let attempt = 0; attempt < 5; attempt += 1) {
      roomCode = generateRoomCode();

      const roomInsert = await client.query<{ id: string }>(
        `
          insert into rooms (code, phase, settings)
          values ($1, 'lobby', $2::jsonb)
          on conflict (code) do nothing
          returning id
        `,
        [
          roomCode,
          JSON.stringify(settings),
        ],
      );

      if (roomInsert.rowCount) {
        roomId = roomInsert.rows[0].id;
        break;
      }
    }

    if (!roomId) {
      throw new Error("Nao foi possivel gerar um codigo de sala unico.");
    }

    const playerInsert = await client.query<{ id: string }>(
      `
        insert into room_players (room_id, nickname, is_host, is_connected)
        values ($1, $2, true, true)
        returning id
      `,
      [roomId, nickname],
    );

    const playerId = playerInsert.rows[0].id;

    await client.query(`update rooms set host_player_id = $1 where id = $2`, [
      playerId,
      roomId,
    ]);

    const sessionToken = generateSessionToken();

    await client.query(
      `
        insert into player_sessions (player_id, session_token)
        values ($1, $2)
      `,
      [playerId, sessionToken],
    );

    await client.query("commit");

    return { roomCode, sessionToken };
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function joinRoomAsPlayer({
  code,
  nickname,
}: JoinRoomInput): Promise<CreateRoomResult> {
  const client = await db.connect();

  try {
    await client.query("begin");

    const roomLookup = await client.query<{ id: string; code: string; phase: string }>(
      `select id, code, phase from rooms where code = $1`,
      [code],
    );

    if (!roomLookup.rowCount) {
      throw new Error("Sala nao encontrada.");
    }

    const room = roomLookup.rows[0];

    if (room.phase === "closed") {
      throw new Error("A sala ja foi encerrada.");
    }

    const playerInsert = await client.query<{ id: string }>(
      `
        insert into room_players (room_id, nickname, is_host, is_connected)
        values ($1, $2, false, true)
        returning id
      `,
      [room.id, nickname],
    );

    const sessionToken = generateSessionToken();

    await client.query(
      `
        insert into player_sessions (player_id, session_token)
        values ($1, $2)
      `,
      [playerInsert.rows[0].id, sessionToken],
    );

    await client.query("commit");

    return { roomCode: room.code, sessionToken };
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function getLobbyByCode(code: string): Promise<LobbySnapshot | null> {
  const room = await syncRoomState(code);

  if (!room) {
    return null;
  }

  const playersResult = await db.query<{
    id: string;
    nickname: string;
    is_host: boolean;
    is_connected: boolean;
    is_eliminated: boolean;
  }>(
    `
      select id, nickname, is_host, is_connected, is_eliminated
      from room_players
      where room_id = $1
      order by created_at asc
    `,
    [room.id],
  );
  const history = await getRoomHistory(room.id, room.code);

  return {
    room,
    players: playersResult.rows.map((player) => ({
      id: player.id,
      nickname: player.nickname,
      isHost: player.is_host,
      isConnected: player.is_connected,
      isEliminated: player.is_eliminated,
    })),
    history,
  };
}

export async function getPlayerSession(sessionToken?: string): Promise<PlayerSession | null> {
  if (!sessionToken) {
    return null;
  }

  const result = await db.query<PlayerSession>(
    `
      select ps.player_id, rp.room_id, rp.nickname
      from player_sessions ps
      join room_players rp on rp.id = ps.player_id
      where ps.session_token = $1
        and ps.revoked_at is null
      limit 1
    `,
    [sessionToken],
  );

  return result.rows[0] ?? null;
}

export async function startRoundByHostSession(sessionToken: string, code: string) {
  const client = await db.connect();

  try {
    await client.query("begin");

    const room = await getRoomByCode(code);

    if (!room) {
      throw new Error("Sala nao encontrada.");
    }

    const session = await getPlayerSession(sessionToken);

    if (!session || session.room_id !== room.id || session.player_id !== room.hostPlayerId) {
      throw new Error("Apenas o host pode iniciar a rodada.");
    }

    const activePlayersResult = await client.query<{ count: string }>(
      `
        select count(*)::text as count
        from room_players
        where room_id = $1
          and is_eliminated = false
      `,
      [room.id],
    );

    if (Number(activePlayersResult.rows[0].count) < 3) {
      throw new Error("Sao necessarios pelo menos 3 jogadores para iniciar.");
    }

    if (Number(activePlayersResult.rows[0].count) <= room.settings.impostorCount) {
      throw new Error("A quantidade de impostores deve ser menor que a de jogadores ativos.");
    }

    const latestRound = await getLatestRound(client, room.id);

    if (latestRound && latestRound.phase !== "result" && room.phase !== "lobby") {
      throw new Error("Ja existe uma rodada em andamento.");
    }

    await createRoundForRoom(client, room.id);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function resetMatchByHostSession(
  sessionToken: string,
  code: string,
  mode: "lobby" | "start",
) {
  const client = await db.connect();

  try {
    await client.query("begin");

    const room = await getRoomByCode(code);
    const session = await getPlayerSession(sessionToken);

    if (!room || !session || session.room_id !== room.id || session.player_id !== room.hostPlayerId) {
      throw new Error("Apenas o host pode reiniciar a partida.");
    }

    await archiveCurrentMatch(client, room);
    await client.query(`delete from rounds where room_id = $1`, [room.id]);
    await client.query(
      `
        update room_players
        set is_eliminated = false
        where room_id = $1
      `,
      [room.id],
    );
    await client.query(`update rooms set phase = 'lobby' where id = $1`, [room.id]);

    if (mode === "start") {
      const activePlayersResult = await client.query<{ count: string }>(
        `
          select count(*)::text as count
          from room_players
          where room_id = $1
        `,
        [room.id],
      );

      if (Number(activePlayersResult.rows[0].count) < 3) {
        throw new Error("Sao necessarios pelo menos 3 jogadores para iniciar.");
      }

      if (Number(activePlayersResult.rows[0].count) <= room.settings.impostorCount) {
        throw new Error(
          "A quantidade de impostores deve ser menor que a de jogadores ativos.",
        );
      }

      await createRoundForRoom(client, room.id);
    }

    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateRoomSettingsByHostSession(
  sessionToken: string,
  code: string,
  input: UpdateRoomSettingsInput,
) {
  const client = await db.connect();
  const settings = sanitizeRoomSettings(input);

  try {
    await client.query("begin");

    const room = await getRoomByCode(code);
    const session = await getPlayerSession(sessionToken);

    if (!room || !session || session.room_id !== room.id || session.player_id !== room.hostPlayerId) {
      throw new Error("Apenas o host pode alterar as configuracoes.");
    }

    const playersCountResult = await client.query<{ count: string }>(
      `
        select count(*)::text as count
        from room_players
        where room_id = $1
      `,
      [room.id],
    );

    if (Number(playersCountResult.rows[0].count) <= settings.impostorCount) {
      throw new Error("A quantidade de impostores deve ser menor que a de jogadores na sala.");
    }

    await client.query(`update rooms set settings = $2::jsonb where id = $1`, [
      room.id,
      JSON.stringify(settings),
    ]);

    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function closeRoomByHostSession(sessionToken: string, code: string) {
  const client = await db.connect();

  try {
    await client.query("begin");

    const room = await getRoomByCode(code);
    const session = await getPlayerSession(sessionToken);

    if (!room || !session || session.room_id !== room.id || session.player_id !== room.hostPlayerId) {
      throw new Error("Apenas o host pode encerrar a partida.");
    }

    await archiveCurrentMatch(client, room);
    await client.query(`delete from rooms where id = $1`, [room.id]);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function getGameSnapshot(
  sessionToken: string | undefined,
  roomCode: string,
): Promise<GameSnapshot | null> {
  const room = await syncRoomState(roomCode);

  if (!room) {
    return null;
  }

  const latestRound = await getLatestRound(db, room.id);
  const session = await getPlayerSession(sessionToken);

  const currentPlayerId = session?.room_id === room.id ? session.player_id : null;

  const currentPlayerRow = currentPlayerId
    ? await db.query<{ is_eliminated: boolean }>(
        `select is_eliminated from room_players where id = $1`,
        [currentPlayerId],
      )
    : null;

  if (!latestRound) {
    return {
      roomCode,
      roomPhase: room.phase,
      roundNumber: null,
      role: null,
      categoryName: null,
      secretWord: null,
      revealDurationSeconds: room.settings.revealDurationSeconds,
      discussionDurationSeconds: room.settings.discussionDurationSeconds,
      votingDurationSeconds: room.settings.votingDurationSeconds,
      revealEndsAt: null,
      discussionEndsAt: null,
      votingEndsAt: null,
      resultEndsAt: null,
      activePlayers: [],
      voteSubmitted: false,
      roundPhase: null,
      currentPlayerId,
      currentPlayerNickname: session?.nickname ?? null,
      currentPlayerEliminated: currentPlayerRow?.rows[0]?.is_eliminated ?? false,
      winner: null,
      winnerReason: null,
      impostorGuesses: [],
      eliminatedPlayerId: null,
      eliminatedPlayerNickname: null,
      voteSummary: [],
      impostorGuess: null,
      canVote: false,
      maxRounds: room.settings.maxRounds,
      isHost: currentPlayerId === room.hostPlayerId,
      roomSettings: room.settings,
    };
  }

  const rolesResult = await db.query<{
    player_id: string;
    role: "civil" | "impostor";
    category_id: string;
    secret_word: string | null;
  }>(
    `
      select player_id, role, category_id, secret_word
      from round_roles
      where round_id = $1
    `,
    [latestRound.id],
  );

  const currentRole = currentPlayerId
    ? rolesResult.rows.find((role) => role.player_id === currentPlayerId) ?? null
    : null;

  const activePlayersResult = await db.query<{
    id: string;
    nickname: string;
  }>(
    `
      select id, nickname
      from room_players
      where room_id = $1
        and is_eliminated = false
      order by created_at asc
    `,
    [room.id],
  );

  const currentVote = currentPlayerId
    ? await db.query<{ id: string }>(
        `
          select id
          from votes
          where round_id = $1
            and voter_player_id = $2
          limit 1
        `,
        [latestRound.id, currentPlayerId],
      )
    : null;

  const category = categories.find((item) => item.id === latestRound.category_id);

  return {
    roomCode,
    roomPhase: room.phase,
    roundNumber: latestRound.round_number,
    role: currentRole?.role ?? null,
    categoryName: category?.name ?? latestRound.category_id,
    secretWord: currentRole?.secret_word ?? null,
    revealDurationSeconds: room.settings.revealDurationSeconds,
    discussionDurationSeconds: room.settings.discussionDurationSeconds,
    votingDurationSeconds: room.settings.votingDurationSeconds,
    revealEndsAt: latestRound.reveal_ends_at?.toISOString() ?? null,
    discussionEndsAt: latestRound.discussion_ends_at?.toISOString() ?? null,
    votingEndsAt: latestRound.voting_ends_at?.toISOString() ?? null,
    resultEndsAt: latestRound.result_ends_at?.toISOString() ?? null,
    activePlayers: activePlayersResult.rows,
    voteSubmitted: Boolean(currentVote?.rowCount),
    roundPhase: latestRound.phase,
    currentPlayerId,
    currentPlayerNickname: session?.nickname ?? null,
    currentPlayerEliminated: currentPlayerRow?.rows[0]?.is_eliminated ?? false,
    winner: latestRound.winner ?? null,
    winnerReason: latestRound.result_payload?.winnerReason ?? null,
    impostorGuesses: latestRound.result_payload?.impostorGuesses ?? [],
    eliminatedPlayerId: latestRound.eliminated_player_id,
    eliminatedPlayerNickname:
      latestRound.result_payload?.eliminatedPlayerNickname ?? null,
    voteSummary: latestRound.result_payload?.voteSummary ?? [],
    impostorGuess: latestRound.impostor_guess,
    canVote:
      latestRound.phase === "voting" &&
      Boolean(currentRole) &&
      !(currentVote?.rowCount) &&
      !(currentPlayerRow?.rows[0]?.is_eliminated),
    maxRounds: room.settings.maxRounds,
    isHost: currentPlayerId === room.hostPlayerId,
    roomSettings: room.settings,
  };
}

export async function submitVoteBySession(
  sessionToken: string,
  roomCode: string,
  input: {
    targetPlayerId: string | null;
    isBlank: boolean;
    wordGuess: string | null;
  },
) {
  const client = await db.connect();

  try {
    await client.query("begin");

    const session = await getPlayerSession(sessionToken);
    const room = await getRoomByCode(roomCode);

    if (!session || !room || session.room_id !== room.id) {
      throw new Error("Sessao invalida para esta sala.");
    }

    const latestRound = await getLatestRound(client, room.id);

    if (!latestRound || latestRound.phase !== "voting") {
      throw new Error("A rodada nao esta em fase de votacao.");
    }

    const roleResult = await client.query<{
      role: "civil" | "impostor";
    }>(
      `
        select role
        from round_roles
        where round_id = $1
          and player_id = $2
        limit 1
      `,
      [latestRound.id, session.player_id],
    );

    if (!roleResult.rowCount) {
      throw new Error("Jogador eliminado nao pode votar nesta rodada.");
    }

    const role = roleResult.rows[0].role;

    if (!input.isBlank && !input.targetPlayerId) {
      throw new Error("Selecione um jogador ou vote em branco.");
    }

    if (role === "impostor" && !normalizeWord(input.wordGuess)) {
      throw new Error("O impostor precisa informar a palavra que acredita ser a correta.");
    }

    if (role === "civil" && !normalizeWord(input.wordGuess)) {
      throw new Error("Confirme a palavra antes de votar.");
    }

    await client.query(
      `
        insert into votes (round_id, voter_player_id, target_player_id, word_guess, is_blank)
        values ($1, $2, $3, $4, $5)
        on conflict (round_id, voter_player_id)
        do update set
          target_player_id = excluded.target_player_id,
          word_guess = excluded.word_guess,
          is_blank = excluded.is_blank
      `,
      [
        latestRound.id,
        session.player_id,
        input.isBlank ? null : input.targetPlayerId,
        input.wordGuess,
        input.isBlank,
      ],
    );

    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function leaveRoomBySession(sessionToken: string, code: string) {
  const client = await db.connect();

  try {
    await client.query("begin");

    const sessionResult = await client.query<{
      player_id: string;
      room_id: string;
    }>(
      `
        select ps.player_id, rp.room_id
        from player_sessions ps
        join room_players rp on rp.id = ps.player_id
        join rooms r on r.id = rp.room_id
        where ps.session_token = $1
          and ps.revoked_at is null
          and r.code = $2
        limit 1
      `,
      [sessionToken, code],
    );

    if (!sessionResult.rowCount) {
      throw new Error("Sessao nao encontrada para esta sala.");
    }

    const { player_id: playerId, room_id: roomId } = sessionResult.rows[0];

    const roomResult = await client.query<{ host_player_id: string | null }>(
      `select host_player_id from rooms where id = $1`,
      [roomId],
    );

    const currentHostPlayerId = roomResult.rows[0]?.host_player_id ?? null;

    await client.query(
      `update player_sessions set revoked_at = now() where session_token = $1 and revoked_at is null`,
      [sessionToken],
    );

    await client.query(`delete from room_players where id = $1`, [playerId]);

    const remainingPlayersResult = await client.query<{
      id: string;
    }>(
      `
        select id
        from room_players
        where room_id = $1
        order by created_at asc
      `,
      [roomId],
    );

    if (!remainingPlayersResult.rowCount) {
      await client.query(`delete from rooms where id = $1`, [roomId]);
      await client.query("commit");
      return;
    }

    if (currentHostPlayerId === playerId) {
      const nextHostId = remainingPlayersResult.rows[0].id;

      await client.query(`update room_players set is_host = false where room_id = $1`, [roomId]);
      await client.query(`update room_players set is_host = true where id = $1`, [nextHostId]);
      await client.query(`update rooms set host_player_id = $1 where id = $2`, [
        nextHostId,
        roomId,
      ]);
    }

    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
