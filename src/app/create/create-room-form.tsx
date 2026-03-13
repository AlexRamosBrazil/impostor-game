"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import type { CreateRoomActionState } from "@/app/create/actions";
import { createRoomAction } from "@/app/create/actions";
import { categories } from "@/data/categories";
import { SubmitButton } from "@/components/submit-button";

const initialState: CreateRoomActionState = {};

export function CreateRoomForm({ enabled }: { enabled: boolean }) {
  const [state, formAction] = useActionState(createRoomAction, initialState);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState(
    categories.map((category) => category.id),
  );

  function toggleCategory(categoryId: string) {
    setSelectedCategoryIds((current) => {
      if (current.includes(categoryId)) {
        return current.length === 1
          ? current
          : current.filter((item) => item !== categoryId);
      }

      return [...current, categoryId];
    });
  }

  return (
    <form action={formAction} className="contents">
      <section className="panel rounded-[32px] p-8">
        <span className="eyebrow">Criar sala</span>
        <h2 className="mt-5 text-4xl font-black tracking-tight">
          Configure a sala para um novo jogo
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Escolha como a partida vai funcionar, defina os tempos e selecione as
          categorias que poderao aparecer.
        </p>

        <div className="mt-8 grid gap-5">
          <label className="grid gap-2 text-sm font-semibold">
            Seu apelido
            <input
              name="nickname"
              className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
              placeholder="Ex.: Paula"
              minLength={2}
              maxLength={24}
              required
              disabled={!enabled}
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Tempo de exibicao do papel
            <select
              name="revealDurationSeconds"
              className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
              defaultValue="8"
              disabled={!enabled}
            >
              <option value="5">5 segundos</option>
              <option value="8">8 segundos</option>
              <option value="10">10 segundos</option>
              <option value="15">15 segundos</option>
            </select>
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Tempo de discussao
            <select
              name="discussionDurationSeconds"
              className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
              defaultValue="180"
              disabled={!enabled}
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
              name="votingDurationSeconds"
              className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
              defaultValue="45"
              disabled={!enabled}
            >
              <option value="30">30 segundos</option>
              <option value="45">45 segundos</option>
              <option value="60">1 minuto</option>
              <option value="90">1 minuto e 30</option>
            </select>
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Limite de rodadas para vitoria do impostor
            <select
              name="maxRounds"
              className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
              defaultValue="5"
              disabled={!enabled}
            >
              <option value="3">3 rodadas</option>
              <option value="5">5 rodadas</option>
              <option value="7">7 rodadas</option>
            </select>
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Quantidade de impostores
            <select
              name="impostorCount"
              className="rounded-2xl border border-line bg-transparent px-4 py-3 outline-none"
              defaultValue="1"
              disabled={!enabled}
            >
              <option value="1">1 impostor</option>
              <option value="2">2 impostores</option>
              <option value="3">3 impostores</option>
            </select>
          </label>

          <div>
            <p className="text-sm font-semibold">Categorias elegiveis para sorteio</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((category) => (
                <label
                  key={category.id}
                  className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
                    selectedCategoryIds.includes(category.id)
                      ? "border-accent bg-accent text-white"
                      : "border-line text-muted"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="enabledCategoryIds"
                    value={category.id}
                    checked={selectedCategoryIds.includes(category.id)}
                    onChange={() => toggleCategory(category.id)}
                    className="sr-only"
                    disabled={!enabled}
                  />
                  {category.name}
                </label>
              ))}
            </div>
          </div>
        </div>
      </section>

      <aside className="panel-strong rounded-[32px] p-8">
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-muted">
          O que acontece depois
        </p>
        <ul className="mt-6 space-y-4 text-sm leading-7 text-muted">
          <li>1. a sala sera criada com um codigo para compartilhar</li>
          <li>2. os jogadores poderao entrar pelo proprio celular</li>
          <li>3. voce vera o lobby com a lista de participantes</li>
          <li>4. quando todos estiverem prontos, basta iniciar o jogo</li>
        </ul>

        {!enabled ? (
          <p className="mt-8 rounded-3xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            Configure `DATABASE_URL` para habilitar a criacao real de salas.
          </p>
        ) : null}

        {state.error ? (
          <p className="mt-8 rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            {state.error}
          </p>
        ) : null}

        <div className="mt-8 flex gap-3">
          <SubmitButton idleLabel="Criar sala" pendingLabel="Criando..." />
          <Link
            href="/"
            className="rounded-full border border-line px-5 py-3 text-sm font-bold"
          >
            Voltar
          </Link>
        </div>
      </aside>
    </form>
  );
}
