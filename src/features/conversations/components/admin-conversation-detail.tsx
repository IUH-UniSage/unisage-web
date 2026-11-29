import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ROUTES } from "@/constants/paths"
import { ReadOnlyConversation } from "@/features/chat/components/chat-conversation-content"
import { CitationDrawer } from "@/features/chat/components/citation-drawer"
import type { Citation } from "@/features/chat/schemas/chat-schemas"
import {
  sameDocumentCitations,
  webCitationUrl,
} from "@/features/chat/utils/citations"
import { useAdminConversationQuery } from "@/features/conversations/queries/admin"
import { formatDateTime } from "@/utils/date"
import { getErrorMessage } from "@/utils/error-handler"

/** `/admin/conversations/:conversationId`: one user's conversation, read-only. */
export function AdminConversationDetail({
  conversationId,
}: {
  conversationId: string
}) {
  const { data, error, isPending } = useAdminConversationQuery(conversationId)
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null)

  const openCitation = (citation: Citation) => {
    const url = webCitationUrl(citation)
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer")
      return
    }
    setActiveCitation(citation)
  }

  return (
    <div className="space-y-4">
      <Button asChild size="sm" variant="ghost">
        <Link to={ROUTES.adminConversations}>
          <ArrowLeft aria-hidden="true" />
          Danh sách hội thoại
        </Link>
      </Button>

      {isPending ? (
        <div aria-label="Đang tải hội thoại" className="space-y-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : error ? (
        <p className="rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2.5 text-sm text-destructive">
          {getErrorMessage(error)}
        </p>
      ) : (
        <>
          <div className="rounded-xl border bg-card px-4 py-3 shadow-xs">
            <h1 className="text-lg font-semibold wrap-break-word">
              {data.conversation.title || "Không có tiêu đề"}
            </h1>
            <p className="mt-1 text-sm wrap-break-word text-muted-foreground">
              {data.conversation.guest
                ? "Khách"
                : [
                    data.conversation.ownerName,
                    data.conversation.ownerCode,
                    data.conversation.ownerEmail,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
              {" · "}
              Tạo lúc {formatDateTime(data.conversation.createdAt)}
              {data.conversation.deletedAt
                ? ` · Đã xoá lúc ${formatDateTime(data.conversation.deletedAt)}`
                : null}
            </p>
          </div>
          <div className="rounded-xl border bg-background">
            {data.messages.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Hội thoại chưa có tin nhắn nào.
              </p>
            ) : (
              <ReadOnlyConversation
                header={null}
                messages={data.messages}
                onOpenCitation={openCitation}
              />
            )}
          </div>
          <CitationDrawer
            citation={activeCitation}
            onClose={() => setActiveCitation(null)}
            relatedCitations={
              activeCitation
                ? sameDocumentCitations(data.messages, activeCitation)
                : []
            }
          />
        </>
      )}
    </div>
  )
}
