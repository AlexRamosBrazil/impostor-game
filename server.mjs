import http from "http";
import { parse } from "url";

import nextEnv from "@next/env";
import next from "next";
import { WebSocketServer } from "ws";

import { realtimeHub } from "./src/lib/realtime/hub.mjs";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const dev = process.argv.includes("--dev");
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = Number(process.env.PORT || 3000);

async function bootstrap() {
  const app = next({ dev, hostname, port });
  const handle = app.getRequestHandler();

  await app.prepare();

  const server = http.createServer((request, response) => {
    const parsedUrl = parse(request.url || "", true);
    void handle(request, response, parsedUrl);
  });

  const wss = new WebSocketServer({ noServer: true });
  const clients = new Set();

  function broadcastRoom(roomCode) {
    for (const client of clients) {
      if (client.roomCode !== roomCode) {
        continue;
      }

      if (client.socket.readyState !== client.socket.OPEN) {
        continue;
      }

      client.socket.send(JSON.stringify({ type: "refresh", roomCode }));
    }
  }

  realtimeHub.on("room:update", broadcastRoom);

  const heartbeat = setInterval(() => {
    const roomCodes = [...new Set([...clients].map((client) => client.roomCode))];
    roomCodes.forEach((roomCode) => broadcastRoom(roomCode));
  }, 1000);

  wss.on("connection", (socket, request) => {
    const { query, pathname } = parse(request.url || "", true);

    if (pathname !== "/ws") {
      socket.close();
      return;
    }

    const roomCode = typeof query.roomCode === "string" ? query.roomCode : "";
    const view = query.view === "play" ? "play" : "lobby";

    if (!roomCode) {
      socket.close();
      return;
    }

    const client = { roomCode, socket, view };
    clients.add(client);
    socket.send(JSON.stringify({ type: "refresh", roomCode }));

    socket.on("close", () => {
      clients.delete(client);
    });

    socket.on("error", () => {
      clients.delete(client);
    });
  });

  server.on("upgrade", (request, socket, head) => {
    const { pathname } = parse(request.url || "", true);

    if (pathname !== "/ws") {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (clientSocket) => {
      wss.emit("connection", clientSocket, request);
    });
  });

  server.listen(port, hostname, () => {
    console.info(
      JSON.stringify({
        level: "info",
        message: "Servidor iniciado",
        context: { hostname, port, realtime: true },
        timestamp: new Date().toISOString(),
      }),
    );
  });

  process.on("SIGTERM", () => {
    clearInterval(heartbeat);
    wss.close();
    server.close();
  });
}

bootstrap().catch((error) => {
  console.error(
    JSON.stringify({
      level: "error",
      message: "Falha ao iniciar o servidor",
      context: {
        error: error instanceof Error ? error.message : String(error),
      },
      timestamp: new Date().toISOString(),
    }),
  );
  process.exit(1);
});
