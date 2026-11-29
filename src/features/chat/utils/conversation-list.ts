import type { Conversation } from "@/features/chat/schemas/chat-schemas"

/** Pinned first (newest pin on top), then the rest in the order the API returned. */
export function splitPinned(conversations: Conversation[]): {
  pinned: Conversation[]
  recent: Conversation[]
} {
  const pinned = conversations
    .filter((conversation) => conversation.pinnedAt)
    .sort((a, b) => (b.pinnedAt ?? "").localeCompare(a.pinnedAt ?? ""))
  return {
    pinned,
    recent: conversations.filter((conversation) => !conversation.pinnedAt),
  }
}
