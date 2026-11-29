import {
  ChevronDown,
  ExternalLink,
  FileText,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react"
import { type ReactNode, useState } from "react"
import { Link } from "react-router-dom"

import { CopyableId } from "@/components/shared/copyable-id"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { adminDocumentChunksPath } from "@/constants/paths"
import type { Citation } from "@/features/chat/schemas/chat-schemas"
import { useAdminConversationTraceQuery } from "@/features/conversations/queries/admin"
import type {
  ConversationTrace,
  DocumentAccess,
} from "@/features/conversations/schemas/admin-conversation-schemas"
import type { TicketContextChunk } from "@/features/support-tickets/schemas/ticket-schemas"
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

function formatPages(chunk: TicketContextChunk) {
  const { pageEnd, pageStart } = chunk
  if (pageStart == null) return null
  return pageEnd != null && pageEnd !== pageStart
    ? `Trang ${pageStart}–${pageEnd}`
    : `Trang ${pageStart}`
}

/** What the viewer needs to open the chunk's document at its page. */
function toCitation(chunk: TicketContextChunk, position: number): Citation {
  return {
    documentId: chunk.documentId,
    index: chunk.index ?? position + 1,
    pageEnd: chunk.pageEnd,
    pageStart: chunk.pageStart,
    section: chunk.section,
    sourceType: chunk.sourceType,
    title: chunk.title || "Tài liệu không tên",
  }
}

function LocationRow({
  label,
  value,
}: {
  label: string
  value?: string | null
}) {
  if (!value) return null
  return (
    <div className="flex gap-2">
      <dt className="w-20 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-break-word">{value}</dd>
    </div>
  )
}

function ChunkCard({
  access,
  chunk,
  defaultOpen,
  onOpenDocument,
}: {
  access?: DocumentAccess
  chunk: TicketContextChunk
  defaultOpen: boolean
  onOpenDocument: () => void
}) {
  const AccessIcon = access?.allowed ? ShieldCheck : ShieldAlert
  return (
    <details className="group rounded-xl border bg-card" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-start gap-2 p-3">
        <Badge className="font-mono" variant="secondary">
          [{chunk.index ?? "?"}]
        </Badge>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-semibold wrap-break-word">
            {chunk.title || "Tài liệu không tên"}
          </p>
          <p className="text-xs text-muted-foreground">
            {[
              formatPages(chunk),
              chunk.score == null ? null : `điểm ${chunk.score.toFixed(2)}`,
              chunk.cited ? "được trích dẫn" : "không trích dẫn",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {access && !access.allowed ? (
            <Badge variant="destructive">Không có quyền</Badge>
          ) : null}
        </div>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
        />
      </summary>

      <div className="space-y-3 border-t p-3 text-xs">
        <section className="space-y-1.5">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold">
            <MapPin aria-hidden="true" className="size-4 text-primary" />
            Chunk nằm ở đâu
          </h3>
          <dl className="space-y-1">
            <LocationRow label="Phòng ban" value={access?.departmentName} />
            <LocationRow label="Tài liệu" value={chunk.title} />
            <LocationRow label="Mục" value={chunk.headingPath?.join(" › ")} />
            <LocationRow label="Đoạn" value={chunk.section} />
            <LocationRow label="Vị trí" value={formatPages(chunk)} />
          </dl>
          {chunk.chunkId ? (
            <p className="flex items-center gap-1 text-muted-foreground">
              Chunk ID: <CopyableId value={chunk.chunkId} />
            </p>
          ) : null}
          {chunk.documentId ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button onClick={onOpenDocument} size="sm">
                <FileText aria-hidden="true" />
                Mở tài liệu đúng trang
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to={adminDocumentChunksPath(chunk.documentId)}>
                  <ExternalLink aria-hidden="true" />
                  Mọi chunk của tài liệu
                </Link>
              </Button>
            </div>
          ) : null}
        </section>

        {access ? (
          <section className="rounded-lg border px-3 py-2">
            <p className="flex items-start gap-1.5 font-semibold">
              <AccessIcon
                aria-hidden="true"
                className={
                  access.allowed
                    ? "size-4 shrink-0 text-success"
                    : "size-4 shrink-0 text-destructive"
                }
              />
              {REASON_LABELS[access.reason]}
            </p>
            {access.found ? (
              <p className="mt-1 text-muted-foreground">
                Quyền của tài liệu:{" "}
                {[
                  access.isPublic
                    ? "Công khai"
                    : `Yêu cầu cấp độ ${access.minAccessLevel ?? 0}`,
                  access.status,
                  access.deleted ? "Đã xoá" : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            ) : null}
          </section>
        ) : null}

        <p className="max-h-72 overflow-y-auto rounded-lg border bg-muted/30 p-3 text-sm leading-6 wrap-break-word whitespace-pre-wrap">
          {chunk.content || "Không lưu nội dung chunk."}
        </p>
      </div>
    </details>
  )
}

function OwnerPermissions({ owner }: { owner: ConversationTrace["owner"] }) {
  const summary = owner.guest
    ? "Khách"
    : owner.superAdmin
      ? `${owner.roleName} · mọi phòng ban`
      : `${owner.roleName ?? "—"} · ${owner.departments.length} phòng ban`
  return (
    <details className="rounded-xl border bg-card p-3">
      <summary className="cursor-pointer text-sm">
        <span className="font-semibold">Quyền người hỏi:</span> {summary}
      </summary>
      {!owner.superAdmin && owner.departments.length ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {owner.departments.map((grant) => (
            <Badge
              className="h-auto whitespace-normal"
              key={grant.departmentId}
              variant="outline"
            >
              {grant.departmentName} · cấp {grant.accessLevel}
            </Badge>
          ))}
        </div>
      ) : null}
      <p className="mt-2 text-xs text-muted-foreground">
        Đối chiếu theo quyền hiện tại, có thể khác lúc trả lời.
      </p>
    </details>
  )
}

/** Where one answer came from: its chunks, where each sits, and who may read it. */
export function AnswerSourcesPanel({
  conversationId,
  messageId,
  onClose,
  onOpenDocument,
  runDetails,
  sourceIndex,
}: {
  conversationId: string
  /** How the answer was produced; shown folded under the sources. */
  runDetails?: ReactNode
  messageId: string
  onClose: () => void
  onOpenDocument: (citation: Citation) => void
  /** The `[n]` clicked in the answer: that chunk opens. */
  sourceIndex?: number
}) {
  const { data, error, isPending } =
    useAdminConversationTraceQuery(conversationId)
  const trace = data?.answers.find((answer) => answer.messageId === messageId)
  const documents = new Map(
    data?.documents.map((document) => [document.documentId, document])
  )
  const [filter, setFilter] = useState<"all" | "cited" | "denied">("all")
  const isDenied = (chunk: TicketContextChunk) =>
    documents.get(chunk.documentId ?? "")?.allowed === false
  const chunks = trace?.chunks ?? []
  const filters = [
    { count: chunks.length, key: "all", label: "Tất cả" },
    {
      count: chunks.filter((chunk) => chunk.cited).length,
      key: "cited",
      label: "Trích dẫn",
    },
    {
      count: chunks.filter(isDenied).length,
      key: "denied",
      label: "Ngoài quyền",
    },
  ] as const
  const shown = chunks.filter(
    (chunk) =>
      filter === "all" || (filter === "cited" ? chunk.cited : isDenied(chunk))
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <h2 className="text-sm font-bold">Nguồn của câu trả lời</h2>
        <Button
          aria-label="Đóng nguồn"
          onClick={onClose}
          size="icon-sm"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {isPending ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : error ? (
          <p className="text-sm text-destructive">{getErrorMessage(error)}</p>
        ) : (
          <>
            <OwnerPermissions owner={data.owner} />
            {!trace ? (
              <p className="text-sm text-muted-foreground">
                Câu trả lời này không có vết truy xuất (tạo trước khi hệ thống
                lưu trace, bị lỗi, hoặc không qua bước truy xuất).
              </p>
            ) : trace.chunks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Không có chunk nào được đưa vào prompt.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {filters.map((item) => (
                    <Button
                      aria-pressed={filter === item.key}
                      key={item.key}
                      onClick={() => setFilter(item.key)}
                      size="sm"
                      variant={filter === item.key ? "default" : "outline"}
                    >
                      {item.label} ({item.count})
                    </Button>
                  ))}
                </div>
                {shown.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Không có chunk nào thuộc nhóm này.
                  </p>
                ) : null}
                {shown.map((chunk, position) => (
                  <ChunkCard
                    access={documents.get(chunk.documentId ?? "")}
                    chunk={chunk}
                    defaultOpen={
                      sourceIndex != null
                        ? chunk.index === sourceIndex
                        : position === 0
                    }
                    // Remounts when the picked [n] changes, so it opens.
                    key={`${messageId}-${chunk.chunkId ?? position}-${sourceIndex ?? ""}`}
                    onOpenDocument={() =>
                      onOpenDocument(toCitation(chunk, position))
                    }
                  />
                ))}
              </>
            )}
            <details className="rounded-xl border bg-card p-3 text-xs">
              <summary className="cursor-pointer text-sm font-semibold">
                Chi tiết kỹ thuật
              </summary>
              <div className="mt-2 space-y-2">
                <p className="flex items-center gap-1 text-muted-foreground">
                  Message ID: <CopyableId value={messageId} />
                </p>
                {trace?.traceId ? (
                  <p className="flex items-center gap-1 text-muted-foreground">
                    Trace ID: <CopyableId value={trace.traceId} />
                  </p>
                ) : null}
                {runDetails}
              </div>
            </details>
            {trace?.webSources.length ? (
              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold">Link web</h3>
                {trace.webSources.map((page, position) => (
                  <p className="text-xs wrap-break-word" key={position}>
                    {page.url ? (
                      <a
                        className="text-primary hover:underline"
                        href={page.url}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {page.index != null ? `[${page.index}] ` : ""}
                        {page.title || page.url}
                      </a>
                    ) : (
                      page.title
                    )}
                  </p>
                ))}
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
