import { ChevronDown, ChevronUp, Search } from "lucide-react"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Message } from "@/features/chat/schemas/chat-schemas"
import type {
  AdminConversation,
  ConversationTrace,
} from "@/features/conversations/schemas/admin-conversation-schemas"
import { describeDevice } from "@/features/conversations/utils/describe-device"

const fold = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d")

export function ConversationStats({
  conversation,
  messages,
  trace,
}: {
  conversation: AdminConversation
  messages: Message[]
  trace?: ConversationTrace
}) {
  const times = messages.flatMap((message) => message.responseTimeMs ?? [])
  const average = times.length
    ? times.reduce((sum, time) => sum + time, 0) / times.length / 1000
    : null
  const usages = trace?.usages ?? []
  const tokens = usages.reduce(
    (sum, usage) => sum + usage.inputTokens + usage.outputTokens,
    0
  )
  const cost = usages.reduce((sum, usage) => sum + (usage.costUsd ?? 0), 0)
  const device = describeDevice(conversation.userAgent)

  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge variant={conversation.deletedAt ? "destructive" : "secondary"}>
        {conversation.deletedAt ? "Đã xoá" : "Đang dùng"}
      </Badge>
      {usages.length ? (
        <>
          <Badge variant="outline">
            Tổng {tokens.toLocaleString("vi-VN")} tokens
          </Badge>
          <Badge variant="outline">Chi phí ${cost.toFixed(4)}</Badge>
        </>
      ) : null}
      {average != null ? (
        <Badge variant="outline">Trả lời TB {average.toFixed(2)}s</Badge>
      ) : null}
      <Badge variant="outline">IP {conversation.clientIp ?? "không ghi"}</Badge>
      {device ? (
        <Badge title={conversation.userAgent ?? undefined} variant="outline">
          {device}
        </Badge>
      ) : null}
    </div>
  )
}

/** Keyword search inside the open conversation, stepping through the matches. */
export function FindInConversation({
  messages,
  onFind,
}: {
  messages: Message[]
  onFind: (messageId: string) => void
}) {
  const [text, setText] = useState("")
  const [position, setPosition] = useState(0)
  const needle = fold(text.trim())
  const matches = needle
    ? messages.filter((message) => fold(message.content).includes(needle))
    : []

  const go = (next: number) => {
    if (!matches.length) return
    const wrapped = (next + matches.length) % matches.length
    setPosition(wrapped)
    onFind(matches[wrapped].id)
  }

  return (
    <div className="flex items-center gap-1">
      <div className="relative flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          aria-label="Tìm trong hội thoại này"
          autoFocus
          className="pl-8"
          onChange={(event) => {
            setText(event.target.value)
            setPosition(-1)
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            event.preventDefault()
            go(position + (event.shiftKey ? -1 : 1))
          }}
          placeholder="Tìm từ khoá trong hội thoại này (Enter)..."
          value={text}
        />
      </div>
      {needle ? (
        <span className="text-xs text-muted-foreground tabular-nums">
          {matches.length ? Math.max(position, 0) + 1 : 0}/{matches.length}
        </span>
      ) : null}
      <Button
        aria-label="Kết quả trước"
        disabled={!matches.length}
        onClick={() => go(position - 1)}
        size="icon-sm"
        variant="ghost"
      >
        <ChevronUp aria-hidden="true" />
      </Button>
      <Button
        aria-label="Kết quả sau"
        disabled={!matches.length}
        onClick={() => go(position + 1)}
        size="icon-sm"
        variant="ghost"
      >
        <ChevronDown aria-hidden="true" />
      </Button>
    </div>
  )
}
