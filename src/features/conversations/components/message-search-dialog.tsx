import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { adminConversationDetailPath } from "@/constants/paths"
import { useMessageSearchQuery } from "@/features/conversations/queries/admin"
import { listQuery } from "@/features/conversations/utils/admin-search-params"
import { useDebounce } from "@/hooks/use-debounce"
import { formatDateTime } from "@/utils/date"
import { getErrorMessage } from "@/utils/error-handler"

const PAGE_SIZE = 15

/**
 * Finds messages by their text, message id or trace id - in every conversation,
 * or only in `conversationId`. A result opens its conversation at that message.
 */
export function MessageSearchDialog({
  conversationId,
  onOpenChange,
}: {
  conversationId?: string
  onOpenChange: (open: boolean) => void
}) {
  const [searchParams] = useSearchParams()
  const [text, setText] = useState("")
  const [role, setRole] = useState("all")
  const [scope, setScope] = useState(conversationId ? "one" : "all")
  const [page, setPage] = useState(1)
  const q = useDebounce(text.trim(), 300)

  const { data, error, isFetching } = useMessageSearchQuery({
    conversationId: scope === "one" ? conversationId : undefined,
    limit: PAGE_SIZE,
    page,
    q,
    role: role === "all" ? undefined : (role as "ASSISTANT" | "USER"),
  })

  const pathTo = (hit: {
    conversationId: string
    messageId: string
    role: string
  }) => {
    const next = new URLSearchParams(listQuery(searchParams))
    next.set("focus", hit.messageId)
    // An answer opens with its sources beside it.
    if (hit.role === "ASSISTANT") next.set("answer", hit.messageId)
    return `${adminConversationDetailPath(hit.conversationId)}?${next}`
  }

  return (
    <Dialog onOpenChange={onOpenChange} open>
      <DialogContent className="flex max-h-[85svh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Tìm tin nhắn</DialogTitle>
          <DialogDescription>
            Theo nội dung (không cần dấu), Message ID hoặc Trace ID.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label="Nội dung cần tìm"
              autoFocus
              className="pl-8"
              onChange={(event) => {
                setText(event.target.value)
                setPage(1)
              }}
              placeholder="Ví dụ: học phí, trace id..."
              value={text}
            />
          </div>
          <Select
            onValueChange={(value) => {
              setRole(value)
              setPage(1)
            }}
            value={role}
          >
            <SelectTrigger aria-label="Lọc theo người gửi">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Hỏi và trả lời</SelectItem>
              <SelectItem value="USER">Chỉ câu hỏi</SelectItem>
              <SelectItem value="ASSISTANT">Chỉ câu trả lời</SelectItem>
            </SelectContent>
          </Select>
          {conversationId ? (
            <Select
              onValueChange={(value) => {
                setScope(value)
                setPage(1)
              }}
              value={scope}
            >
              <SelectTrigger aria-label="Phạm vi tìm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="one">Hội thoại này</SelectItem>
                <SelectItem value="all">Mọi hội thoại</SelectItem>
              </SelectContent>
            </Select>
          ) : null}
        </div>

        <div className="min-h-40 flex-1 overflow-y-auto">
          {error ? (
            <p className="text-sm text-destructive">{getErrorMessage(error)}</p>
          ) : !q ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nhập từ khoá để tìm.
            </p>
          ) : !data ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Đang tìm...
            </p>
          ) : data.data.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Không tìm thấy tin nhắn nào.
            </p>
          ) : (
            <ul className="space-y-2" aria-busy={isFetching}>
              {data.data.map((hit) => (
                <li key={hit.messageId}>
                  <Link
                    className="block rounded-lg border p-3 hover:bg-muted"
                    onClick={() => onOpenChange(false)}
                    to={pathTo(hit)}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <Badge variant="secondary">
                        {hit.role === "USER" ? "Câu hỏi" : "Trả lời"}
                      </Badge>
                      {hit.status === "ERROR" ? (
                        <Badge variant="destructive">Lỗi</Badge>
                      ) : null}
                      <span className="font-medium text-foreground">
                        {hit.conversationTitle || "Không có tiêu đề"}
                      </span>
                      <span>
                        {hit.guest ? "Khách" : hit.ownerName || hit.ownerCode}
                      </span>
                      <span>{formatDateTime(hit.createdAt)}</span>
                    </div>
                    <p className="mt-1 line-clamp-3 text-sm wrap-break-word">
                      {hit.snippet || "(trống)"}
                    </p>
                    {hit.traceId ? (
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        {hit.traceId}
                      </p>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {q && data && data.totalItems > 0 ? (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{data.totalItems} kết quả</span>
            <div className="flex items-center gap-2">
              <Button
                aria-label="Trang trước"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                size="icon-sm"
                variant="ghost"
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              {page}/{data.totalPages}
              <Button
                aria-label="Trang sau"
                disabled={page >= data.totalPages}
                onClick={() => setPage(page + 1)}
                size="icon-sm"
                variant="ghost"
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
