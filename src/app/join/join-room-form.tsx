"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { JoinRoomActionState } from "@/app/join/actions";
import { joinRoomAction } from "@/app/join/actions";
import { SubmitButton } from "@/components/submit-button";

const initialState: JoinRoomActionState = {};

export function JoinRoomForm({
  enabled,
  initialCode = "",
}: {
  enabled: boolean;
  initialCode?: string;
}) {
  const [state, formAction] = useActionState(joinRoomAction, initialState);

  return (
    <form action={formAction} className="panel rounded-[32px] p-8">
      <span className="eyebrow">Entrar na sala</span>
      <h2 className="mt-5 text-4xl font-black tracking-tight">
        Entrada por codigo curto
      </h2>
      <p className="mt-4 text-base leading-7 text-muted">
        Entre com o codigo da sala e seu nickname para participar de uma sessao.
      </p>

      <div className="mt-8 grid gap-5">
        <label className="grid gap-2 text-sm font-semibold">
          Codigo da sala
          <input
            name="code"
            className="rounded-2xl border border-line bg-transparent px-4 py-3 uppercase outline-none"
            placeholder="ABC123"
            defaultValue={initialCode}
            minLength={6}
            maxLength={6}
            required
            disabled={!enabled}
          />
        </label>

        <label className="grid gap-2 text-sm font-semibold">
          Seu apelido
          <input
            name="nickname"
            className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
            placeholder="Ex.: Diego"
            minLength={2}
            maxLength={24}
            required
            disabled={!enabled}
          />
        </label>
      </div>

      {!enabled ? (
        <p className="mt-8 rounded-3xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          Configure `DATABASE_URL` para habilitar entrada real em salas.
        </p>
      ) : null}

      {state.error ? (
        <p className="mt-8 rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {state.error}
        </p>
      ) : null}

      <div className="mt-8 flex gap-3">
        <SubmitButton idleLabel="Entrar" pendingLabel="Entrando..." />
        <Link
          href="/demo/lobby"
          className="rounded-full border border-line px-5 py-3 text-sm font-bold"
        >
          Ver lobby exemplo
        </Link>
      </div>
    </form>
  );
}
