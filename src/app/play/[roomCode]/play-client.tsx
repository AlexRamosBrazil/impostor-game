"use client";

import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  EyeOff,
  LogOut,
  LoaderCircle,
  MessageSquareText,
  RotateCcw,
  Settings2,
  ShieldQuestion,
  Vote,
} from "lucide-react";

import { getRoomSocketUrl } from "@/lib/realtime/browser";

type Snapshot = {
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
  voteSummary: Array<{ playerId: string; nickname: string; votes: number }>;
  impostorGuess: string | null;
  canVote: boolean;
  maxRounds: number;
  isHost: boolean;
  roomSettings: {
    enabledCategoryIds: string[];
    revealDurationSeconds: number;
    discussionDurationSeconds: number;
    votingDurationSeconds: number;
    maxRounds: number;
    impostorCount: number;
  };
};

function formatCountdown(targetIso: string | null) {
  if (!targetIso) return "00:00";
  const secondsLeft = Math.max(
    Math.ceil((new Date(targetIso).getTime() - Date.now()) / 1000),
    0,
  );
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function PlayClient({ initialSnapshot }: { initialSnapshot: Snapshot }) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [wordGuess, setWordGuess] = useState("");
  const [selectedTargetId, setSelectedTargetId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [tick, setTick] = useState(0);
  const lastForcedSyncRef = useRef<string | null>(null);

  function applySnapshot(nextSnapshot: Snapshot) {
    setSnapshot((current) => {
      const shouldResetVoteFields =
        current.roundNumber !== nextSnapshot.roundNumber ||
        current.roundPhase !== nextSnapshot.roundPhase;

      if (shouldResetVoteFields) {
        setWordGuess("");
        setSelectedTargetId("");
        setError(null);
      }

      return nextSnapshot;
    });
  }

  const refreshSnapshot = useEffectEvent(async () => {
    const response = await fetch(`/api/rooms/${snapshot.roomCode}/round`, {
      cache: "no-store",
    });

    if (!response.ok) {
      router.push("/");
      return;
    }

    const payload = (await response.json()) as {
      roomFound?: boolean;
      snapshot?: Snapshot;
    };

    if (!payload.roomFound || !payload.snapshot) {
      router.push("/");
      return;
    }

    applySnapshot(payload.snapshot);
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTick((value) => value + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (snapshot.roomPhase === "lobby") {
      router.push(`/room/${snapshot.roomCode}`);
    }
  }, [router, snapshot.roomCode, snapshot.roomPhase]);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let isActive = true;

    function connect() {
      if (!isActive) {
        return;
      }

      socket = new WebSocket(getRoomSocketUrl(snapshot.roomCode, "play"));

      socket.onmessage = async () => {
        try {
          await refreshSnapshot();
        } catch {
          return;
        }
      };

      socket.onclose = () => {
        if (isActive) {
          reconnectTimer = window.setTimeout(connect, 1200);
        }
      };
    }

    connect();

    return () => {
      isActive = false;

      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
      }

      socket?.close();
    };
  }, [router, snapshot.roomCode]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshSnapshot().catch(() => undefined);
    }, 2000);

    return () => window.clearInterval(interval);
  }, [snapshot.roomCode]);

  const countdown = (() => {
    void tick;
    if (snapshot.roundPhase === "reveal") return formatCountdown(snapshot.revealEndsAt);
    if (snapshot.roundPhase === "discussion") {
      return formatCountdown(snapshot.discussionEndsAt);
    }
    if (snapshot.roundPhase === "voting") return formatCountdown(snapshot.votingEndsAt);
    if (snapshot.roundPhase === "result") return formatCountdown(snapshot.resultEndsAt);
    return "00:00";
  })();

  useEffect(() => {
    if (!snapshot.roundNumber || !snapshot.roundPhase) {
      return;
    }

    if (countdown !== "00:00") {
      lastForcedSyncRef.current = null;
      return;
    }

    const syncKey = `${snapshot.roundNumber}:${snapshot.roundPhase}`;

    if (lastForcedSyncRef.current === syncKey) {
      return;
    }

    lastForcedSyncRef.current = syncKey;
    const timeout = window.setTimeout(() => {
      void refreshSnapshot().catch(() => undefined);
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [countdown, snapshot.roundNumber, snapshot.roundPhase]);

  const isImpostor = snapshot.role === "impostor";
  const votingOptions = snapshot.activePlayers.filter(
    (player) => player.id !== snapshot.currentPlayerId,
  );
  const isEliminatedWaiting =
    snapshot.currentPlayerEliminated &&
    !snapshot.winner &&
    snapshot.roundPhase !== "result";

  async function handleSubmitVote() {
    startTransition(async () => {
      setError(null);

      const response = await fetch(`/api/rooms/${snapshot.roomCode}/vote`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          targetPlayerId: selectedTargetId === "blank" ? null : selectedTargetId,
          isBlank: selectedTargetId === "blank",
          wordGuess,
        }),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Nao foi possivel registrar o voto.");
        return;
      }

    });
  }

  async function handleHostAction(action: "start" | "lobby" | "close") {
    startTransition(async () => {
      setError(null);

      const endpoint =
        action === "close"
          ? `/api/rooms/${snapshot.roomCode}/close`
          : `/api/rooms/${snapshot.roomCode}/reset`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body:
          action === "close"
            ? null
            : JSON.stringify({
                mode: action,
              }),
      });

      const payload = (await response.json()) as { error?: string; redirectTo?: string };

      if (!response.ok) {
        setError(payload.error ?? "Nao foi possivel concluir a acao do host.");
        return;
      }

      if (payload.redirectTo) {
        router.push(payload.redirectTo);
        return;
      }

      router.refresh();
    });
  }

  const headerText =
    snapshot.roundPhase === "reveal"
      ? "Reveal privado"
      : snapshot.roundPhase === "discussion"
        ? "Tempo de discussao"
        : snapshot.roundPhase === "voting"
          ? "Votacao"
          : "Resultado";

  return (
    <main className="page-shell mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 pb-20 lg:px-8">
      <section className="panel rounded-[32px] p-8 text-center">
        <span className="eyebrow">{headerText}</span>
        <h2 className="mt-5 text-4xl font-black tracking-tight">
          Sala {snapshot.roomCode}
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted">
          {snapshot.roundNumber ? `Rodada ${snapshot.roundNumber} de ${snapshot.maxRounds}. ` : ""}
          Contador atual: {countdown}
        </p>
      </section>

      {snapshot.role ? (
        <section className="grid gap-6">
          <article
            className={`${isImpostor ? "panel-strong" : "panel"} rounded-[32px] p-8 text-center`}
          >
            <div
              className={`mx-auto flex size-14 items-center justify-center rounded-2xl ${
                isImpostor ? "bg-accent text-white" : "bg-card-strong text-background"
              }`}
            >
              {isImpostor ? (
                <ShieldQuestion className="size-6" />
              ) : (
                <EyeOff className="size-6" />
              )}
            </div>
            <p className="mt-5 text-sm font-bold uppercase tracking-[0.22em] text-muted">
              {isImpostor
                ? snapshot.roomSettings.impostorCount > 1
                  ? "Voce faz parte dos impostores"
                  : "Voce e o impostor"
                : "Voce e um civil"}
            </p>
            <h3 className="mt-3 text-3xl font-black">
              Categoria: {snapshot.categoryName}
            </h3>
            <p className="mt-3 text-lg text-muted">
              {isImpostor
                ? "Sua pista e apenas a categoria. Observe a conversa e tente descobrir a palavra."
                : `Palavra secreta: ${snapshot.secretWord}`}
            </p>
          </article>
        </section>
      ) : null}

      {!isEliminatedWaiting && snapshot.roundPhase === "reveal" ? (
        <section className="grid gap-6">
          <article className="panel rounded-[32px] p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-card-strong text-background">
              <EyeOff className="size-6" />
            </div>
            <p className="mt-5 text-sm font-bold uppercase tracking-[0.22em] text-muted">
              Tempo para memorizar seu papel
            </p>
            <h3 className="mt-3 text-5xl font-black">{countdown}</h3>
            <p className="mt-3 text-lg text-muted">
              Quando esse tempo acabar, a rodada passa automaticamente para a discussao.
            </p>
          </article>
        </section>
      ) : null}

      {isEliminatedWaiting ? (
        <section className="panel rounded-[32px] p-8 text-center">
          <p className="text-lg text-muted">
            Voce foi eliminado. Aguarde o host iniciar a proxima rodada ou o fim da partida.
          </p>
        </section>
      ) : null}

      {!isEliminatedWaiting && snapshot.roundPhase === "discussion" ? (
        <section className="grid gap-6">
          <article className="panel rounded-[32px] p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-card-strong text-background">
              <MessageSquareText className="size-6" />
            </div>
            <p className="mt-5 text-sm font-bold uppercase tracking-[0.22em] text-muted">
              Tempo de discussao
            </p>
            <h3 className="mt-3 text-5xl font-black">{countdown}</h3>
            <p className="mt-3 text-lg text-muted">
              Debatam e preparem a votacao antes que o tempo acabe.
            </p>
          </article>
        </section>
      ) : null}

      {!isEliminatedWaiting && snapshot.roundPhase === "voting" ? (
        <section className="grid gap-6">
          <article className="panel rounded-[32px] p-8">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-card-strong text-background">
              <Vote className="size-6" />
            </div>
            <p className="mt-5 text-center text-sm font-bold uppercase tracking-[0.22em] text-muted">
              Tempo de votacao
            </p>
            <h3 className="mt-3 text-center text-5xl font-black">{countdown}</h3>

            {snapshot.voteSubmitted ? (
              <p className="mt-6 text-center text-lg text-muted">
                Seu voto ja foi enviado. Aguarde os demais jogadores.
              </p>
            ) : snapshot.canVote ? (
              <div className="mt-8 grid gap-5">
                <label className="grid gap-2 text-sm font-semibold">
                  {isImpostor
                    ? "Qual palavra voce acha que foi sorteada?"
                    : "Confirme a palavra sorteada"}
                  <input
                    value={wordGuess}
                    onChange={(event) => setWordGuess(event.target.value)}
                    className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
                    placeholder={isImpostor ? "Digite seu palpite" : "Digite a palavra"}
                  />
                </label>

                <label className="grid gap-2 text-sm font-semibold">
                  {isImpostor
                    ? "Quem voce quer eliminar?"
                    : "Quem voce acha que e o impostor?"}
                  <select
                    value={selectedTargetId}
                    onChange={(event) => setSelectedTargetId(event.target.value)}
                    className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
                  >
                    <option value="">Selecione um jogador</option>
                    <option value="blank">Votar em branco</option>
                    {votingOptions.map((player) => (
                      <option key={player.id} value={player.id}>
                        {player.nickname}
                      </option>
                    ))}
                  </select>
                </label>

                {error ? (
                  <p className="rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                    {error}
                  </p>
                ) : null}

                <button
                  type="button"
                  onClick={handleSubmitVote}
                  disabled={isPending}
                  className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="inline-flex items-center gap-2">
                    {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
                    Enviar voto
                  </span>
                </button>
              </div>
            ) : (
              <p className="mt-6 text-center text-lg text-muted">
                Aguarde a liberacao da votacao.
              </p>
            )}
          </article>
        </section>
      ) : null}

      {snapshot.roundPhase === "result" || snapshot.winner ? (
        <section className="grid gap-6">
          <article className="panel rounded-[32px] p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-card-strong text-background">
              <CheckCircle2 className="size-6" />
            </div>
            <p className="mt-5 text-sm font-bold uppercase tracking-[0.22em] text-muted">
              Resultado da rodada
            </p>
            <p className="mt-4 text-lg text-muted">
              {snapshot.eliminatedPlayerNickname
                ? `${snapshot.eliminatedPlayerNickname} foi eliminado.`
                : "Nao houve eliminado por maioria de votos."}
            </p>
            <div className="mt-6 grid gap-3">
              {snapshot.voteSummary.map((entry) => (
                <div
                  key={entry.playerId}
                  className="flex items-center justify-between rounded-2xl border border-line px-4 py-3"
                >
                  <span>{entry.nickname}</span>
                  <strong>{entry.votes} voto(s)</strong>
                </div>
              ))}
            </div>
            {snapshot.impostorGuess ? (
              <p className="mt-6 text-sm text-muted">
                Palpite do impostor: {snapshot.impostorGuess}
              </p>
            ) : null}
            {snapshot.winner ? (
              <>
                <p className="mt-6 text-xl font-bold">
                  {snapshot.winner === "players"
                    ? "Os jogadores venceram."
                    : snapshot.roomSettings.impostorCount > 1
                      ? "Os impostores venceram."
                      : "O impostor venceu."}
                </p>
                {snapshot.isHost ? (
                  <div className="mt-8 grid gap-5 rounded-[28px] border border-line p-5 text-left">
                    <p className="text-sm font-bold uppercase tracking-[0.18em] text-muted">
                      Controles do host
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => handleHostAction("start")}
                        disabled={isPending}
                        className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="inline-flex items-center gap-2">
                          {isPending ? <LoaderCircle className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                          Nova partida
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHostAction("lobby")}
                        disabled={isPending}
                        className="rounded-full border border-line px-5 py-3 text-sm font-bold"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Settings2 className="size-4" />
                          Alterar configuracoes
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHostAction("close")}
                        disabled={isPending}
                        className="rounded-full border border-line px-5 py-3 text-sm font-bold"
                      >
                        <span className="inline-flex items-center gap-2">
                          <LogOut className="size-4" />
                          Encerrar partida
                        </span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="mt-6 text-sm text-muted">
                Nova rodada iniciara automaticamente apos este contador: {countdown}
              </p>
            )}
            {snapshot.winnerReason ? (
              <p className="mt-3 text-sm text-muted">{snapshot.winnerReason}</p>
            ) : null}
            {snapshot.impostorGuesses.length ? (
              <div className="mt-4 grid gap-2 text-left">
                {snapshot.impostorGuesses.map((entry) => (
                  <p key={entry.playerId} className="text-sm text-muted">
                    {entry.nickname}: {entry.guess ?? "sem palpite"}
                  </p>
                ))}
              </div>
            ) : null}
          </article>
        </section>
      ) : null}

      <section className="panel rounded-[32px] p-6 text-center text-sm text-muted">
        {isEliminatedWaiting
          ? "Voce segue na sala, mas aguardando a definicao da proxima rodada."
          : snapshot.roundPhase === "reveal"
          ? "Confira seu papel e prepare-se para o inicio da rodada."
          : snapshot.roundPhase === "discussion"
            ? "A discussao esta em andamento."
            : snapshot.roundPhase === "voting"
              ? "Envie seu voto antes do tempo acabar."
              : "Aguarde a resolucao da rodada."}
      </section>
    </main>
  );
}
