import { useEffect, useRef, useState } from "react"

import {
  ingestionEventSchema,
  type IngestionEvent,
} from "@/features/ingestion/schemas/ingestion-schemas"
import { aiHttpClient } from "@/lib/ai-client"

const RECONNECT_BASE_MS = 1000
const RECONNECT_MAX_MS = 15_000

// Confirmed live (Task 8 spike): backend-java sets `accessToken` as an
// httpOnly cookie at login, api-gateway's AuthenticationFilter (a
// GlobalFilter, applies to the WS upgrade too) reads it and injects the
// JWT-derived X-User-* headers plus X-Internal-Secret. A browser's native
// WebSocket sends matching-domain cookies automatically on the handshake,
// so this authenticates the same way any other request does - no token
// plumbing here.
//
// The AI base URL may be absolute (`http://localhost:8400/api/v1/ai`) or
// relative to the page (`/api/v1/ai`, the same-origin production build).
// Resolve it against the page URL, then switch the scheme to ws/wss.
export function eventsWsUrl(
  base: string = aiHttpClient.defaults.baseURL ??
    "http://localhost:8400/api/v1/ai",
  pageUrl: string = window.location.href
): string {
  const url = new URL(base, pageUrl)
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
  url.pathname = `${url.pathname.replace(/\/$/, "")}/ingestion/events`
  return url.toString()
}

export type IngestionEventsConnection = {
  /**
   * Bumps on every reconnect (not the first connect) so a consumer can
   * re-run its reconciliation sweep for events missed while disconnected.
   */
  reconnectNonce: number
}

/**
 * One WebSocket to the broadcast `/ingestion/events` channel, shared by
 * whatever screen mounts it. Auto-reconnects with capped exponential
 * backoff. Frames are zod-validated before reaching `onEvent`.
 */
export function useIngestionEvents(
  onEvent: (event: IngestionEvent) => void,
  { enabled = true }: { enabled?: boolean } = {}
): IngestionEventsConnection {
  const onEventRef = useRef(onEvent)
  useEffect(() => {
    onEventRef.current = onEvent
  })

  const [reconnectNonce, setReconnectNonce] = useState(0)

  useEffect(() => {
    if (!enabled) return

    let socket: WebSocket | null = null
    let reconnectTimer: number | undefined
    let attempt = 0
    let hasConnectedOnce = false
    let closedByUnmount = false

    const connect = () => {
      socket = new WebSocket(eventsWsUrl())

      socket.onopen = () => {
        attempt = 0
        if (hasConnectedOnce) setReconnectNonce((nonce) => nonce + 1)
        hasConnectedOnce = true
      }

      socket.onmessage = (message: MessageEvent<string>) => {
        let parsed: unknown
        try {
          parsed = JSON.parse(message.data)
        } catch {
          return
        }
        const result = ingestionEventSchema.safeParse(parsed)
        if (result.success) onEventRef.current(result.data)
      }

      socket.onclose = () => {
        if (closedByUnmount) return
        const delay = Math.min(
          RECONNECT_BASE_MS * 2 ** attempt,
          RECONNECT_MAX_MS
        )
        attempt += 1
        reconnectTimer = window.setTimeout(connect, delay)
      }
    }

    connect()

    return () => {
      closedByUnmount = true
      if (reconnectTimer) window.clearTimeout(reconnectTimer)
      // close() while still CONNECTING makes the browser abort the TCP
      // connection (StrictMode's dev double-mount hits this every time) -
      // wait for the handshake and close cleanly instead.
      const current = socket
      if (current?.readyState === WebSocket.CONNECTING) {
        current.onmessage = null
        current.onopen = () => current.close()
      } else {
        current?.close()
      }
    }
  }, [enabled])

  return { reconnectNonce }
}
