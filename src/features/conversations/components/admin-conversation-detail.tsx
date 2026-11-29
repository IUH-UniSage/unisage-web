import { ArrowLeft } from "lucide-react"
import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ROUTES } from "@/constants/paths"
import { ReadOnlyConversation } from "@/features/chat/components/chat-conversation-content"
import { CitationDrawer } from "@/features/chat/components/citation-drawer"
import type { Citation } from "@/features/chat/schemas/chat-schemas"
import {
  sameDocumentCitations,
  webCitationUrl,
} from "@/features/chat/utils/citations"
import { AdminConversationTrace } from "@/features/conversations/components/admin-conversation-trace"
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

  // In the URL, so a trace being debugged can be reloaded or sent to someone.
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get("tab") === "trace" ? "trace" : "chat"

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
          <Tabs
            onValueChange={(value) =>
              setSearchParams(value === "trace" ? { tab: value } : {}, {
                replace: true,
              })
            }
            value={tab}
          >
            <TabsList>
              <TabsTrigger value="chat">Hội thoại</TabsTrigger>
              <TabsTrigger value="trace">Truy vết</TabsTrigger>
            </TabsList>
            <TabsContent value="chat">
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
            </TabsContent>
            <TabsContent value="trace">
              <AdminConversationTrace
                conversationId={conversationId}
                messages={data.messages}
              />
            </TabsContent>
          </Tabs>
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
