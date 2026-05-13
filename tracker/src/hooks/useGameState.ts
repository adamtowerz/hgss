"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { GameState, WsMessage } from "@/types/hgss";

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return;

    const wsPort = process.env.NEXT_PUBLIC_WS_PORT ?? "3001";
    const url = `ws://${window.location.hostname}:${wsPort}`;
    const socket = new WebSocket(url);
    ws.current = socket;
    setStatus("connecting");

    socket.onopen = () => setStatus("connected");

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as WsMessage;
        if (msg.type !== "state") return;
        setState(msg.data);
      } catch {}
    };

    socket.onclose = () => {
      setStatus("disconnected");
      reconnectTimer.current = setTimeout(connect, 2000);
    };

    socket.onerror = () => {
      setStatus("error");
      socket.close();
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      ws.current?.close();
    };
  }, [connect]);

  // Keep-alive ping
  useEffect(() => {
    const id = setInterval(() => {
      if (ws.current?.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: "ping" }));
      }
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  function markMissed(location: string) {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "markMissed", location }));
    }
  }

  return { state, status, markMissed };
}
