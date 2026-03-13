# Especificacao Objetiva

## Produto

`Jogo do Impostor` e um jogo social multiplayer online para mobile e desktop. Um host cria uma sala, jogadores entram com um codigo curto e cada participante recebe seu papel em uma tela privada.

## Escopo atual do MVP

O produto ja implementa:

- criacao e entrada em sala
- sessao por cookie
- lobby e rodada com WebSocket
- configuracao de sala pelo host
- configuracao da quantidade de impostores
- QR code para entrada
- reveal privado
- discussao temporizada
- votacao temporizada
- eliminacao
- avaliacao imediata de vitoria
- continuidade automatica da partida quando nao ha vencedor
- historico de partidas encerradas por sala
- pos-partida com acoes do host

## Fluxo principal

1. O host cria a sala e escolhe apelido, categorias e tempos.
2. Os jogadores entram com o codigo da sala.
3. O host inicia a partida quando houver pelo menos 3 jogadores ativos.
4. O servidor sorteia categoria, palavra secreta e impostor.
5. Cada jogador visualiza apenas seu proprio papel.
6. A rodada passa por `reveal`, `discussion`, `voting` e `result`.
7. Se nao houver vencedor, uma nova rodada e aberta automaticamente.
8. Se houver vencedor, o host decide se inicia uma nova partida, volta ao lobby ou encerra a sala.

## Regras implementadas

- minimo de 3 jogadores para iniciar
- 1 a 3 impostores por partida
- categorias habilitadas definidas pelo host
- o impostor ve apenas a categoria
- civis veem categoria e palavra
- a partir da segunda rodada sem vencedor:
  - mantem os mesmos impostores sobreviventes
  - mantem a mesma palavra
  - usa reveal no tempo minimo
- jogadores eliminados deixam de votar e passam a aguardar o desfecho
- existe voto em branco
- a eliminacao so acontece com maioria simples sem empate

## Condicoes de vitoria

Os jogadores vencem quando:

- o impostor recebe maioria dos votos e e eliminado

O impostor vence quando:

- algum impostor acerta a palavra secreta na votacao
- o limite de rodadas configurado pelo host e atingido
- a quantidade de jogadores restantes e igual a quantidade de impostores

## Estados de sala e rodada

Estados da sala:

- `lobby`
- `reveal`
- `discussion`
- `voting`
- `result`
- `closed`

Estados de rodada:

- `reveal`
- `discussion`
- `voting`
- `result`

## Arquitetura atual

- frontend em `Next.js 16`
- rotas e paginas via `App Router`
- persistencia em `PostgreSQL`
- acesso ao banco com `pg`
- sessao de jogador por cookie HTTP-only
- sincronizacao de estado por WebSocket em `/ws`
- snapshots de estado servidos pelas rotas HTTP da aplicacao
- servidor customizado em `server.mjs`
- logs estruturados no servidor e nas rotas

## Modelo de dados

- `rooms`
  - codigo, fase, host e configuracoes
- `room_players`
  - participantes, host, status e eliminacao
- `player_sessions`
  - sessao anonima por jogador
- `rounds`
  - fase atual, palavra, timers, vencedor e payload de resultado
- `round_roles`
  - papel privado por jogador na rodada
- `votes`
  - alvo votado, voto em branco e palavra informada
- `match_history`
  - historico agregado das partidas encerradas
- `match_round_history`
  - historico resumido por rodada

## Pendencias conhecidas

- adicionar metricas e tracing
- suportar multiplas salas com maior volume simultaneo
- separar workers de sincronizacao em tempo real
- melhorar politicas de retencao do historico
- criar testes automatizados de fluxo completo
