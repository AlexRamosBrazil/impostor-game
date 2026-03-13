"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  LoaderCircle,
  LogOut,
  PencilLine,
  QrCode,
  RadioTower,
  Save,
  Users,
  X,
} from "lucide-react";

import { GAME_LIMITS } from "@/config/game";
import { categories } from "@/data/categories";
import { getRoomSocketUrl } from "@/lib/realtime/browser";

type LobbyPlayer = {
  id: string;
  nickname: string;
  isHost: boolean;
  isConnected: boolean;
  isEliminated: boolean;
};

type MatchHistoryEntry = {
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

export type LobbyState = {
  roomFound: boolean;
  room: {
    id: string;
    code: string;
    phase: string;
    hostPlayerId: string | null;
    settings: {
      enabledCategoryIds: string[];
      revealDurationSeconds: number;
      discussionDurationSeconds: number;
      votingDurationSeconds: number;
      maxRounds: number;
      impostorCount: number;
    };
  } | null;
  players: LobbyPlayer[];
  history: MatchHistoryEntry[];
  currentPlayer: {
    id: string;
    nickname: string;
    isHost: boolean;
  } | null;
  canStart: boolean;
};

type LobbyClientProps = {
  code: string;
  initialState: LobbyState;
  joinUrl: string;
  qrCodeDataUrl: string;
};

export function LobbyClient({
  code,
  initialState,
  joinUrl,
  qrCodeDataUrl,
}: LobbyClientProps) {
  const router = useRouter();
  const [state, setState] = useState(initialState);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [isPending, startTransition] = useTransition();
  const [settingsDraft, setSettingsDraft] = useState(initialState.room?.settings ?? null);
  const [isEditingSettings, setIsEditingSettings] = useState(false);

  useEffect(() => {
    if (state.room?.phase && state.room.phase !== "lobby") {
      router.push(`/play/${code}`);
    }
  }, [code, router, state.room?.phase]);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let isActive = true;

    function connect() {
      if (!isActive) {
        return;
      }

      socket = new WebSocket(getRoomSocketUrl(code, "lobby"));

      socket.onmessage = async () => {
        try {
          const response = await fetch(`/api/rooms/${code}`, {
            cache: "no-store",
          });

          if (!response.ok) {
            return;
          }

          const payload = (await response.json()) as LobbyState;
          setState(payload);
          if (!isEditingSettings) {
            setSettingsDraft(payload.room?.settings ?? null);
          }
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
  }, [code, isEditingSettings]);

  const canStart = useMemo(
    () =>
      state.canStart &&
      state.players.filter((player) => !player.isEliminated).length >= GAME_LIMITS.minPlayers,
    [state.canStart, state.players],
  );

  const enabledCategoryNames =
    settingsDraft?.enabledCategoryIds
      .map((id) => categories.find((category) => category.id === id)?.name)
      .filter(Boolean) ?? [];

  async function handleStartRound() {
    startTransition(async () => {
      setError(null);

      const response = await fetch(`/api/rooms/${code}/start`, {
        method: "POST",
      });

      const payload = (await response.json()) as { error?: string; redirectTo?: string };

      if (!response.ok) {
        setError(payload.error ?? "Nao foi possivel iniciar a rodada.");
        return;
      }

      router.push(payload.redirectTo ?? `/play/${code}`);
    });
  }

  async function handleLeaveRoom() {
    startTransition(async () => {
      setError(null);

      const response = await fetch(`/api/rooms/${code}/leave`, {
        method: "POST",
      });

      const payload = (await response.json()) as { error?: string; redirectTo?: string };

      if (!response.ok) {
        setError(payload.error ?? "Nao foi possivel sair da sala.");
        return;
      }

      router.push(payload.redirectTo ?? "/");
      router.refresh();
    });
  }

  async function handleCopy(value: string, type: "code" | "link") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setError("Nao foi possivel copiar os dados da sala.");
    }
  }

  async function handleSaveSettings() {
    if (!settingsDraft) {
      return;
    }

    startTransition(async () => {
      setError(null);

      const response = await fetch(`/api/rooms/${code}/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settingsDraft),
      });

      const payload = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "Nao foi possivel atualizar as configuracoes.");
        return;
      }

      setIsEditingSettings(false);
    });
  }

  function handleStartEditingSettings() {
    setSettingsDraft(state.room?.settings ?? null);
    setIsEditingSettings(true);
  }

  function handleCancelEditingSettings() {
    setSettingsDraft(state.room?.settings ?? null);
    setIsEditingSettings(false);
    setError(null);
  }

  return (
    <>
      <section className="panel rounded-[32px] p-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="eyebrow">
            <RadioTower className="size-4" />
            Lobby ao vivo
          </span>
          <span className="rounded-full border border-line px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-muted">
            Sala {code}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
          <div>
            <h2 className="text-4xl font-black tracking-tight">Aguardando jogadores</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
              Os jogadores aparecem aqui assim que entram na sala, para o host acompanhar tudo com tranquilidade.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleCopy(code, "code")}
              className="rounded-full border border-line px-4 py-3 text-sm font-bold"
            >
              <span className="inline-flex items-center gap-2">
                <Copy className="size-4" />
                {copied === "code" ? "Codigo copiado" : "Copiar codigo"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleCopy(joinUrl, "link")}
              className="rounded-full border border-line px-4 py-3 text-sm font-bold"
            >
              <span className="inline-flex items-center gap-2">
                <QrCode className="size-4" />
                {copied === "link" ? "Link copiado" : "Copiar link"}
              </span>
            </button>
          </div>
        </div>

        {state.currentPlayer ? (
          <p className="mt-6 rounded-3xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            Sessao ativa como {state.currentPlayer.nickname}
            {state.currentPlayer.isHost ? " (host)." : "."}
          </p>
        ) : null}

        <div className="mt-8 grid gap-4">
          {state.players.map((player) => (
            <article
              key={player.id}
              className="flex items-center justify-between rounded-3xl border border-line px-5 py-4"
            >
              <div>
                <p className="text-lg font-bold">{player.nickname}</p>
                <p className="text-sm text-muted">
                  {player.isHost
                    ? "Host da sala"
                    : player.isEliminated
                      ? "Eliminado"
                      : "Participante"}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-2 text-xs font-bold uppercase tracking-[0.18em] ${
                  player.isConnected
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                    : "bg-black/8 text-muted dark:bg-white/8"
                }`}
              >
                {player.isConnected ? "Online" : "Reconectando"}
              </span>
            </article>
          ))}
        </div>

        {!state.roomFound ? (
          <p className="mt-6 rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            Sala nao encontrada.
          </p>
        ) : null}
      </section>

      <aside className="space-y-6">
        <section className="panel-strong rounded-[32px] p-8">
          <div className="flex items-center gap-3">
            <Users className="size-5" />
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-muted">
              Setup da rodada
            </p>
          </div>

          <ul className="mt-6 space-y-4 text-sm leading-7 text-muted">
            <li>1. minimo de 3 jogadores conectados</li>
            <li>2. a quantidade de impostores deve ser menor que a de jogadores</li>
            <li>3. apenas o host pode iniciar</li>
            <li>4. o lobby agora aceita entrada por codigo e QR code</li>
          </ul>

          {error ? (
            <p className="mt-6 rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleStartRound}
              disabled={!canStart || isPending}
              className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-2">
                {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
                Iniciar rodada
              </span>
            </button>

            <button
              type="button"
              onClick={handleLeaveRoom}
              disabled={isPending}
              className="rounded-full border border-line px-5 py-3 text-sm font-bold"
            >
              <span className="inline-flex items-center gap-2">
                <LogOut className="size-4" />
                Sair da sala
              </span>
            </button>
          </div>

          <div className="mt-8 rounded-[28px] border border-line p-5">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-muted">
              Entrada rapida
            </p>
            <div className="mt-4 flex flex-col items-center gap-4 text-center">
              <Image
                src={qrCodeDataUrl}
                alt={`QR code da sala ${code}`}
                width={160}
                height={160}
                className="rounded-3xl border border-line bg-white p-3"
                unoptimized
              />
              <p className="text-xs break-all text-muted">{joinUrl}</p>
            </div>
          </div>

          {state.currentPlayer?.isHost && settingsDraft ? (
            <div className="mt-8 grid gap-5 rounded-[28px] border border-line p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-muted">
                  Configuracoes da sala
                </p>
                {!isEditingSettings ? (
                  <button
                    type="button"
                    onClick={handleStartEditingSettings}
                    className="rounded-full border border-line px-4 py-2 text-sm font-bold"
                  >
                    <span className="inline-flex items-center gap-2">
                      <PencilLine className="size-4" />
                      Editar
                    </span>
                  </button>
                ) : null}
              </div>

              {!isEditingSettings ? (
                <div className="grid gap-4 text-sm text-muted">
                  <div className="grid gap-1 rounded-2xl border border-line px-4 py-3">
                    <strong className="text-foreground">Tempo de exibicao do papel</strong>
                    <span>{settingsDraft.revealDurationSeconds} segundos</span>
                  </div>
                  <div className="grid gap-1 rounded-2xl border border-line px-4 py-3">
                    <strong className="text-foreground">Tempo de discussao</strong>
                    <span>{settingsDraft.discussionDurationSeconds} segundos</span>
                  </div>
                  <div className="grid gap-1 rounded-2xl border border-line px-4 py-3">
                    <strong className="text-foreground">Tempo de votacao</strong>
                    <span>{settingsDraft.votingDurationSeconds} segundos</span>
                  </div>
                  <div className="grid gap-1 rounded-2xl border border-line px-4 py-3">
                    <strong className="text-foreground">Limite de rodadas</strong>
                    <span>{settingsDraft.maxRounds}</span>
                  </div>
                  <div className="grid gap-1 rounded-2xl border border-line px-4 py-3">
                    <strong className="text-foreground">Quantidade de impostores</strong>
                    <span>{settingsDraft.impostorCount}</span>
                  </div>
                  <div className="grid gap-1 rounded-2xl border border-line px-4 py-3">
                    <strong className="text-foreground">Categorias habilitadas</strong>
                    <span>{enabledCategoryNames.join(", ")}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="grid gap-2 text-sm font-semibold">
                      Tempo de exibicao do papel
                      <select
                        value={String(settingsDraft.revealDurationSeconds)}
                        onChange={(event) =>
                          setSettingsDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  revealDurationSeconds: Number(event.target.value),
                                }
                              : current,
                          )
                        }
                        className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
                      >
                        <option value="3">3 segundos</option>
                        <option value="5">5 segundos</option>
                        <option value="8">8 segundos</option>
                        <option value="10">10 segundos</option>
                        <option value="15">15 segundos</option>
                      </select>
                    </label>

                    <label className="grid gap-2 text-sm font-semibold">
                      Tempo de discussao
                      <select
                        value={String(settingsDraft.discussionDurationSeconds)}
                        onChange={(event) =>
                          setSettingsDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  discussionDurationSeconds: Number(event.target.value),
                                }
                              : current,
                          )
                        }
                        className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
                      >
                        <option value="60">1 minuto</option>
                        <option value="120">2 minutos</option>
                        <option value="180">3 minutos</option>
                        <option value="240">4 minutos</option>
                      </select>
                    </label>

                    <label className="grid gap-2 text-sm font-semibold">
                      Tempo de votacao
                      <select
                        value={String(settingsDraft.votingDurationSeconds)}
                        onChange={(event) =>
                          setSettingsDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  votingDurationSeconds: Number(event.target.value),
                                }
                              : current,
                          )
                        }
                        className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
                      >
                        <option value="30">30 segundos</option>
                        <option value="45">45 segundos</option>
                        <option value="60">1 minuto</option>
                        <option value="90">1 minuto e 30</option>
                      </select>
                    </label>

                    <label className="grid gap-2 text-sm font-semibold">
                      Limite de rodadas
                      <select
                        value={String(settingsDraft.maxRounds)}
                        onChange={(event) =>
                          setSettingsDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  maxRounds: Number(event.target.value),
                                }
                              : current,
                          )
                        }
                        className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
                      >
                        <option value="3">3 rodadas</option>
                        <option value="5">5 rodadas</option>
                        <option value="7">7 rodadas</option>
                        <option value="10">10 rodadas</option>
                      </select>
                    </label>
                  </div>

                  <label className="grid gap-2 text-sm font-semibold">
                    Quantidade de impostores
                    <select
                      value={String(settingsDraft.impostorCount)}
                      onChange={(event) =>
                        setSettingsDraft((current) =>
                          current
                            ? {
                                ...current,
                                impostorCount: Number(event.target.value),
                              }
                            : current,
                        )
                      }
                      className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
                    >
                      <option value="1">1 impostor</option>
                      <option value="2">2 impostores</option>
                      <option value="3">3 impostores</option>
                    </select>
                  </label>

                  <div className="grid gap-2">
                    <p className="text-sm font-semibold">Categorias elegiveis para sorteio</p>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((category) => {
                        const isSelected = settingsDraft.enabledCategoryIds.includes(category.id);

                        return (
                          <button
                            key={category.id}
                            type="button"
                            onClick={() =>
                              setSettingsDraft((current) => {
                                if (!current) {
                                  return current;
                                }

                                if (current.enabledCategoryIds.includes(category.id)) {
                                  if (current.enabledCategoryIds.length === 1) {
                                    return current;
                                  }

                                  return {
                                    ...current,
                                    enabledCategoryIds: current.enabledCategoryIds.filter(
                                      (id) => id !== category.id,
                                    ),
                                  };
                                }

                                return {
                                  ...current,
                                  enabledCategoryIds: [...current.enabledCategoryIds, category.id],
                                };
                              })
                            }
                            className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                              isSelected
                                ? "border-accent bg-accent text-white"
                                : "border-line text-muted"
                            }`}
                          >
                            {category.name}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-xs text-muted">{enabledCategoryNames.join(", ")}</p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      disabled={isPending}
                      className="rounded-full border border-line px-5 py-3 text-sm font-bold"
                    >
                      <span className="inline-flex items-center gap-2">
                        {isPending ? (
                          <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                          <Save className="size-4" />
                        )}
                        Salvar configuracoes
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCancelEditingSettings}
                      disabled={isPending}
                      className="rounded-full border border-line px-5 py-3 text-sm font-bold"
                    >
                      <span className="inline-flex items-center gap-2">
                        <X className="size-4" />
                        Cancelar
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </section>

        <section className="panel rounded-[32px] p-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-muted">
            Historico recente
          </p>

          <div className="mt-6 grid gap-4">
            {state.history.length ? (
              state.history.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-3xl border border-line px-5 py-4 text-sm"
                >
                  <p className="font-bold">
                    {entry.winner === "players"
                      ? "Jogadores venceram"
                      : entry.winner === "impostor"
                        ? "Impostores venceram"
                        : "Partida encerrada"}
                  </p>
                  <p className="mt-2 text-muted">
                    {entry.totalRounds} rodada(s) • categoria {entry.categoryName ?? "n/d"} •
                    palavra {entry.secretWord ?? "n/d"}
                  </p>
                  {entry.winnerReason ? (
                    <p className="mt-2 text-muted">{entry.winnerReason}</p>
                  ) : null}
                </article>
              ))
            ) : (
              <p className="rounded-3xl border border-line px-5 py-4 text-sm text-muted">
                Ainda nao ha partidas encerradas nesta sala.
              </p>
            )}
          </div>
        </section>
      </aside>
    </>
  );
}
