import { TextSearch } from "lucide-react"

import type { Message } from "@/features/chat/schemas/chat-schemas"
import type { ConversationTrace } from "@/features/conversations/schemas/admin-conversation-schemas"
import { cn } from "@/lib/utils"

/** One line under an answer: opens its sources, and flags what looks wrong. */
export function ReplyTraceSummary({
  data,
  message,
  onSelect,
  selected,
}: {
  data?: ConversationTrace
  message: Message
  onSelect: () => void
  selected: boolean
}) {
  const trace = data?.answers.find((answer) => answer.messageId === message.id)
  const chunks = trace?.chunks ?? []
  const denied = chunks.filter((chunk) =>
    data?.documents.some(
      (document) =>
        document.documentId === chunk.documentId && !document.allowed
    )
  ).length
  const models = new Set(
    data?.usages
      .find((usage) => usage.messageId === message.id)
      ?.steps.flatMap((step) =>
        step.node === "GenerationSynthesisNode" ? (step.model ?? []) : []
      )
  )
  const problems = [
    message.status === "COMPLETED" ? null : message.status,
    trace && !chunks.length ? "không có chunk" : null,
    denied ? `${denied} chunk ngoài quyền` : null,
  ].filter(Boolean)

  const label = !data
    ? "Xem nguồn"
    : !trace
      ? "Không có trace"
      : `${chunks.length} chunk · ${chunks.filter((chunk) => chunk.cited).length} trích dẫn`

  return (
    <button
      aria-label="Xem nguồn của câu trả lời"
      aria-pressed={selected}
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full border px-3 py-1 text-left text-xs text-muted-foreground hover:bg-muted",
        selected && "border-primary bg-secondary text-foreground",
        problems.length && "border-destructive/40"
      )}
      onClick={onSelect}
      type="button"
    >
      <TextSearch aria-hidden="true" className="size-3.5 text-primary" />
      <span>{label}</span>
      {problems.length ? (
        <span className="font-semibold text-destructive">
          {problems.join(" · ")}
        </span>
      ) : null}
      {models.size ? <span>{[...models].join(", ")}</span> : null}
    </button>
  )
}
