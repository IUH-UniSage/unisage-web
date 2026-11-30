import { describe, expect, it } from "vitest"

import { eventsWsUrl } from "@/features/ingestion/hooks/use-ingestion-events"

describe("eventsWsUrl", () => {
  it("resolves a relative base against an https page as wss", () => {
    expect(
      eventsWsUrl("/api/v1/ai", "https://unisage.bhub.id.vn/admin/documents")
    ).toBe("wss://unisage.bhub.id.vn/api/v1/ai/ingestion/events")
  })

  it("resolves a relative base against an http page as ws", () => {
    expect(eventsWsUrl("/api/v1/ai", "http://localhost:5173/ingester")).toBe(
      "ws://localhost:5173/api/v1/ai/ingestion/events"
    )
  })

  it("keeps an absolute base's host and maps http to ws", () => {
    expect(
      eventsWsUrl("http://localhost:8400/api/v1/ai", "https://example.com/")
    ).toBe("ws://localhost:8400/api/v1/ai/ingestion/events")
  })

  it("maps an absolute https base to wss and tolerates a trailing slash", () => {
    expect(
      eventsWsUrl("https://api.example.com/api/v1/ai/", "http://localhost/")
    ).toBe("wss://api.example.com/api/v1/ai/ingestion/events")
  })
})
