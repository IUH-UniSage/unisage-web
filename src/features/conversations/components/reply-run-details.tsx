import type { Message } from "@/features/chat/schemas/chat-schemas"
import type { ConversationTrace } from "@/features/conversations/schemas/admin-conversation-schemas"

const formatMs = (ms: number) => `${ms.toLocaleString("vi-VN")} ms`

/** How one answer was produced: models, tokens, time, each call and the stored metadata. */
export function ReplyRunDetails({
  data,
  message,
}: {
  data?: ConversationTrace
  message: Message
}) {
  const usage = data?.usages.find((item) => item.messageId === message.id)
  const models = [
    ...new Set(usage?.steps.flatMap((step) => step.model ?? []) ?? []),
  ]
  const tokens = usage ? usage.inputTokens + usage.outputTokens : null
  const latency = message.responseTimeMs ?? usage?.latencyMs
  const hasMetadata = Object.keys(message.metadata ?? {}).length > 0

  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <p className="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
        <span>{models.length ? models.join(", ") : "Không ghi model"}</span>
        {usage ? (
          <span>
            {tokens?.toLocaleString("vi-VN")} tokens (vào{" "}
            {usage.inputTokens.toLocaleString("vi-VN")}, ra{" "}
            {usage.outputTokens.toLocaleString("vi-VN")})
          </span>
        ) : null}
        {latency != null ? <span>{formatMs(latency)}</span> : null}
        {usage && latency ? (
          <span>{((usage.outputTokens * 1000) / latency).toFixed(1)} t/s</span>
        ) : null}
        {usage?.costUsd != null ? (
          <span>${usage.costUsd.toFixed(5)}</span>
        ) : null}
      </p>
      {usage?.steps.length ? (
        <details>
          <summary className="cursor-pointer font-medium">
            Các bước gọi model ({usage.steps.length})
          </summary>
          <ol className="mt-1 space-y-0.5 rounded-lg border bg-muted/30 p-2 font-mono">
            {usage.steps.map((step, position) => (
              <li className="wrap-break-word" key={position}>
                {step.node} · {step.model ?? "?"} · {step.inputTokens}→
                {step.outputTokens}
                {step.latencyMs != null ? ` · ${formatMs(step.latencyMs)}` : ""}
                {step.status === "SUCCESS" ? null : (
                  <span className="text-destructive">
                    {" "}
                    · {step.status} {step.errorCode}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      {hasMetadata ? (
        <details>
          <summary className="cursor-pointer font-medium">
            Metadata (JSON)
          </summary>
          <pre className="mt-1 max-h-60 overflow-auto rounded-lg border bg-muted/30 p-2">
            {JSON.stringify(message.metadata, null, 2)}
          </pre>
        </details>
      ) : null}
    </div>
  )
}
