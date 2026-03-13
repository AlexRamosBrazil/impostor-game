# Jogo do Impostor

Jogo social multiplayer online inspirado no projeto original `impostor-game`, agora com sala online, rodada sincronizada e papel privado por jogador.

## Status atual

O projeto ja cobre o fluxo principal do MVP:

- criacao de sala com codigo curto
- entrada de jogadores por apelido
- sessao por cookie
- lobby e rodada em tempo real por WebSocket
- configuracao de categorias e tempos pelo host
- configuracao da quantidade de impostores
- entrada por QR code
- reveal privado por jogador
- discussao, votacao e resultado com persistencia em PostgreSQL
- eliminacao de jogadores
- historico de partidas por sala
- reaproveitamento dos mesmos impostores sobreviventes e da mesma palavra nas rodadas seguintes, quando nao ha vencedor
- controles de pos-partida para o host: nova partida, voltar ao lobby e encerrar a sala
- logs estruturados no servidor e nas rotas principais

## Stack

- `Next.js 16` com `App Router`
- `React 19`
- `TypeScript`
- `Tailwind CSS 4`
- `PostgreSQL`
- `pg`
- `ws`
- `qrcode`
- `Zod`

## Regras implementadas

- minimo de 3 jogadores para iniciar
- 1 a 3 impostores por partida
- o host cria a sala e configura:
  - categorias habilitadas
  - quantidade de impostores
  - tempo de reveal
  - tempo de discussao
  - tempo de votacao
  - limite de rodadas
- na primeira rodada, o reveal usa o tempo configurado
- a partir da segunda rodada sem vencedor, os mesmos impostores sobreviventes e a mesma palavra sao mantidos e o reveal usa o tempo minimo
- o impostor vota em um jogador e informa qual palavra acha que foi sorteada
- os civis confirmam a palavra e votam em um suspeito
- existe opcao de voto em branco
- se o impostor for eliminado por maioria, os jogadores vencem
- os impostores vencem se algum deles acertar a palavra, se o limite de rodadas for atingido ou se restarem participantes em numero igual ao numero de impostores ativos

## Estrutura

```text
src/
  app/
    api/rooms/[code]/
    create/
    join/
    play/[roomCode]/
    room/[code]/
  components/
  config/
  data/
  lib/
docs/
  product-spec.md
sql/
  schema.sql
```

## Requisitos

- Node.js 20+
- npm 10+
- PostgreSQL 14+ acessivel pela `DATABASE_URL`

## Configuracao

Crie um arquivo `.env.local` a partir de `.env.example`:

```env
DATABASE_URL=postgresql://postgres@127.0.0.1:5433/jogo_do_impostor
SESSION_COOKIE_NAME=impostor_session
```

## Banco de dados

Com o PostgreSQL em execucao e a `DATABASE_URL` configurada, rode:

```bash
npm run db:setup
```

O script cria a base indicada na `DATABASE_URL` se ela ainda nao existir e aplica `sql/schema.sql`.

Tabelas principais:

- `rooms`
- `room_players`
- `player_sessions`
- `rounds`
- `round_roles`
- `votes`

## Executando localmente

```bash
npm install
npm run db:setup
npm run dev
```

Aplicacao: `http://localhost:3000`

Observacao: a aplicacao depende do servidor customizado em [server.mjs](./server.mjs) para habilitar o WebSocket.
Na pratica, o WebSocket sinaliza atualizacoes em tempo real e o cliente busca o snapshot atual pelas rotas da API, o que reduz complexidade e melhora a resiliencia.

## Scripts

```bash
npm run db:setup
npm run dev
npm run lint
npm run build
npm run start
```

Observacao: neste ambiente de trabalho o `build` compila, mas a etapa final ainda pode falhar com `spawn EPERM` por causa da sandbox local.

## Documentacao adicional

- especificacao funcional: [`docs/product-spec.md`](./docs/product-spec.md)
- schema do banco: [`sql/schema.sql`](./sql/schema.sql)

## Limites conhecidos do MVP

- sem autenticacao permanente de usuarios
- sem notificacoes
- sem suporte a voz/chat
- sem separacao de ambiente para logs e metricas
- historico ainda sem filtros ou paginacao
- sincronizacao em tempo real ainda baseada em broadcast por sala, sem camada dedicada para alto volume

## Melhorias futuras sugeridas

- adicionar metricas e tracing para latencia de rodada e falhas de socket
- separar historico em uma pagina dedicada por sala
- implementar testes end-to-end cobrindo criacao, lobby, rodada e encerramento
- adicionar observabilidade externa, como Sentry ou OpenTelemetry
- evoluir o protocolo em tempo real para eventos mais granulares

## Publicacao no GitHub

Checklist recomendado antes do primeiro push:

1. confirmar que `.env.local`, `.next/`, `.postgres/` e `node_modules/` nao serao versionados
2. revisar `README.md`, `docs/product-spec.md` e `sql/schema.sql`
3. rodar `npm run lint` e `npx tsc --noEmit`
4. rodar `npm run db:setup` no banco alvo antes do primeiro uso
5. criar o repositório remoto e fazer o push da branch `main`
