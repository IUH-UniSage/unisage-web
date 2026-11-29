import { ChevronDown, ShieldAlert, ShieldCheck, UserRound } from "lucide-react"

import { CopyableId } from "@/components/shared/copyable-id"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import type { Message } from "@/features/chat/schemas/chat-schemas"
import { useAdminConversationTraceQuery } from "@/features/conversations/queries/admin"
import type {
  ConversationTrace,
  DocumentAccess,
} from "@/features/conversations/schemas/admin-conversation-schemas"
import {
  TicketContextChunks,
  TicketWebSources,
} from "@/features/support-tickets/components/ticket-retrieval-trace"
import { getErrorMessage } from "@/utils/error-handler"

const REASON_LABELS: Record<DocumentAccess["reason"], string> = {
  DEPARTMENT_GRANTED: "Đủ cấp độ ở phòng ban của tài liệu",
  DOCUMENT_NOT_FOUND: "Tài liệu không còn trong cơ sở dữ liệu",
  GUEST_NOT_PUBLIC: "Khách chỉ được xem tài liệu công khai",
  LEVEL_TOO_LOW: "Cấp độ của người dùng thấp hơn yêu cầu",
  NO_DEPARTMENT_GRANT: "Người dùng không có quyền ở phòng ban này",
  PUBLIC: "Tài liệu công khai",
  SUPER_ADMIN: "Quản trị tối cao xem được mọi tài liệu",
}

function AccessBadge({ access }: { access?: DocumentAccess }) {
  if (!access) return null
  return access.allowed ? (
    <Badge className="bg-success/15 text-success">Có quyền</Badge>
  ) : (
    <Badge variant="destructive">Không có quyền</Badge>
  )
}

function DocumentPermission({ access }: { access?: DocumentAccess }) {
  if (!access) return null
  const Icon = access.allowed ? ShieldCheck : ShieldAlert
  const facts = access.found
    ? [
        access.departmentName ?? "Chưa gán phòng ban",
        access.isPublic
          ? "Công khai"
          : `Yêu cầu cấp độ ${access.minAccessLevel ?? 0}`,
        access.status,
        access.deleted ? "Đã xoá" : null,
      ].filter(Boolean)
    : []
  return (
    <div className="rounded-lg border px-3 py-2 text-xs">
      <p className="flex items-start gap-1.5 font-semibold">
        <Icon
          aria-hidden="true"
          className={
            access.allowed
              ? "size-4 shrink-0 text-success"
              : "size-4 shrink-0 text-destructive"
          }
        />
        {REASON_LABELS[access.reason]}
      </p>
      {facts.length > 0 ? (
        <p className="mt-1 text-muted-foreground">
          Quyền của tài liệu: {facts.join(" · ")}
        </p>
      ) : null}
    </div>
  )
}

function OwnerPermissions({ owner }: { owner: ConversationTrace["owner"] }) {
  return (
    <section className="rounded-xl border bg-card px-4 py-3 shadow-xs">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <UserRound aria-hidden="true" className="size-4 text-primary" />
        Quyền của người hỏi
      </h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <Badge variant="secondary">
          {owner.guest ? "Khách" : `Vai trò: ${owner.roleName ?? "—"}`}
        </Badge>
        {owner.superAdmin ? (
          <Badge>Mọi phòng ban</Badge>
        ) : (
          owner.departments.map((grant) => (
            <Badge
              className="h-auto whitespace-normal"
              key={grant.departmentId}
              variant="outline"
            >
              {grant.departmentName} · cấp {grant.accessLevel}
            </Badge>
          ))
        )}
      </div>
      {!owner.superAdmin && owner.departments.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Không có quyền phòng ban nào: chỉ đọc được tài liệu công khai.
        </p>
      ) : null}
      <p className="mt-2 text-xs text-muted-foreground">
        Quyền được đối chiếu theo dữ liệu hiện tại, có thể khác lúc câu trả lời
        được tạo.
      </p>
    </section>
  )
}

/** One card per answer: the question, the answer, and what retrieval fed it. */
export function AdminConversationTrace({
  conversationId,
  messages,
}: {
  conversationId: string
  messages: Message[]
}) {
  const { data, error, isPending } =
    useAdminConversationTraceQuery(conversationId)

  if (isPending) return <Skeleton className="h-40 rounded-xl" />
  if (error) {
    return (
      <p className="rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2.5 text-sm text-destructive">
        {getErrorMessage(error)}
      </p>
    )
  }

  const documents = new Map(
    data.documents.map((document) => [document.documentId, document])
  )
  const traces = new Map(data.answers.map((trace) => [trace.messageId, trace]))
  const turns = messages.flatMap((message, position) =>
    message.role === "ASSISTANT"
      ? [
          {
            answer: message,
            question: messages
              .slice(0, position)
              .findLast((previous) => previous.role === "USER"),
            trace: traces.get(message.id),
          },
        ]
      : []
  )

  return (
    <div className="space-y-4">
      <OwnerPermissions owner={data.owner} />
      {turns.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Hội thoại chưa có câu trả lời nào.
        </p>
      ) : (
        <div className="space-y-3">
          {turns.map(({ answer, question, trace }) => {
            const denied = new Set(
              trace?.chunks
                .map((chunk) => chunk.documentId)
                .filter((id) => id && documents.get(id)?.allowed === false)
            ).size
            return (
              // <details>, not a second accordion: a nested Radix accordion
              // inherits the outer one's measured height and is mis-sized.
              <details
                className="group rounded-xl border bg-card px-4 shadow-xs"
                key={answer.id}
              >
                <summary className="flex cursor-pointer list-none items-start gap-3 py-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="line-clamp-2 font-semibold wrap-break-word">
                      {question?.content ?? "(Không có câu hỏi)"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">
                        {trace
                          ? `${trace.chunks.length} chunk`
                          : "Không có trace"}
                      </Badge>
                      {denied > 0 ? (
                        <Badge variant="destructive">
                          {denied} tài liệu ngoài quyền
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
                  />
                </summary>
                <div className="space-y-3 pb-4">
                  <p className="max-h-60 overflow-y-auto rounded-lg border bg-muted/30 p-3 text-sm leading-6 wrap-break-word whitespace-pre-wrap">
                    {answer.content || "(Câu trả lời trống)"}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      Message ID: <CopyableId value={answer.id} />
                    </span>
                    {trace?.traceId ? (
                      <span className="inline-flex items-center gap-1">
                        Trace ID: <CopyableId value={trace.traceId} />
                      </span>
                    ) : null}
                  </div>
                  {trace ? (
                    <>
                      <TicketContextChunks
                        renderChunkBadge={(chunk) => (
                          <AccessBadge
                            access={documents.get(chunk.documentId ?? "")}
                          />
                        )}
                        renderChunkDetail={(chunk) => (
                          <DocumentPermission
                            access={documents.get(chunk.documentId ?? "")}
                          />
                        )}
                        ticket={{
                          contextChunks: trace.chunks,
                          webSources: trace.webSources,
                        }}
                      />
                      {trace.webSources.length > 0 ? (
                        <TicketWebSources
                          ticket={{
                            contextChunks: trace.chunks,
                            webSources: trace.webSources,
                          }}
                        />
                      ) : null}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Câu trả lời này không có vết truy xuất (tạo trước khi hệ
                      thống lưu trace, bị lỗi, hoặc không qua bước truy xuất).
                    </p>
                  )}
                </div>
              </details>
            )
          })}
        </div>
      )}
    </div>
  )
}
