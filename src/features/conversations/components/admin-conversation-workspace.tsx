import { ArrowLeft, Info, MessagesSquare, Search, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"

import { ConfirmDeleteDialog } from "@/components/shared/dialog/confirm-delete-dialog"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { ROUTES } from "@/constants/paths"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { PERMISSION_POLICIES } from "@/features/auth/utils/permission-policies"
import { ReadOnlyConversation } from "@/features/chat/components/chat-conversation-content"
import { CitationDrawer } from "@/features/chat/components/citation-drawer"
import type { Citation } from "@/features/chat/schemas/chat-schemas"
import {
  sameDocumentCitations,
  webCitationUrl,
} from "@/features/chat/utils/citations"
import { AdminConversationSidebar } from "@/features/conversations/components/admin-conversation-sidebar"
import { AnswerSourcesPanel } from "@/features/conversations/components/answer-sources-panel"
import {
  ConversationStats,
  FindInConversation,
} from "@/features/conversations/components/conversation-header-tools"
import { ReplyRunDetails } from "@/features/conversations/components/reply-run-details"
import { ReplyTraceSummary } from "@/features/conversations/components/reply-trace-summary"
import {
  useAdminConversationQuery,
  useAdminConversationTraceQuery,
  useDeleteAdminConversationMutation,
} from "@/features/conversations/queries/admin"
import { listQuery } from "@/features/conversations/utils/admin-search-params"
import { useMediaQuery } from "@/hooks/use-media-query"
import { cn } from "@/lib/utils"
import { formatDateTime } from "@/utils/date"
import { getErrorMessage } from "@/utils/error-handler"
import { hasAnyPermissionInfo } from "@/utils/permissions"

/**
 * `/admin/conversations[/:conversationId]`: everyone's conversations read like
 * the chat. Picking an answer opens where it came from beside it.
 */
export function AdminConversationWorkspace({
  conversationId,
}: {
  conversationId?: string
}) {
  return (
    // Fills the screen under the workspace header, over the page's bottom padding.
    <div className="-mb-20 flex h-[calc(100svh-6.5rem)] min-h-[32rem] overflow-hidden rounded-xl border bg-background shadow-xs">
      <AdminConversationSidebar
        className={cn(
          "w-full shrink-0 md:w-80 xl:w-[25rem]",
          conversationId && "hidden md:flex"
        )}
        selectedId={conversationId}
      />
      {conversationId ? (
        <ConversationPane
          conversationId={conversationId}
          key={conversationId}
        />
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground md:flex">
          <MessagesSquare aria-hidden="true" className="size-10" />
          <p className="text-sm">
            Chọn một hội thoại, rồi bấm vào câu trả lời để xem nó lấy từ đâu.
          </p>
        </div>
      )}
    </div>
  )
}

// Below this the sources slide over the chat instead of squeezing it.
const THREE_COLUMNS_QUERY = "(min-width: 1400px)"

function ConversationPane({ conversationId }: { conversationId: string }) {
  const navigate = useNavigate()
  const { session } = useAuth()
  const canDelete = hasAnyPermissionInfo(
    session?.permissions ?? [],
    PERMISSION_POLICIES.adminConversationsDelete
  )
  const { data, error, isPending } = useAdminConversationQuery(conversationId)
  const deleteConversation = useDeleteAdminConversationMutation()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [openDocument, setOpenDocument] = useState<Citation | null>(null)
  const isDesktop = useMediaQuery(THREE_COLUMNS_QUERY)

  // The picked answer is in the URL, so a bug being traced can be sent to someone.
  const [searchParams, setSearchParams] = useSearchParams()
  const answerId = searchParams.get("answer")
  const sourceIndex = Number(searchParams.get("source")) || undefined
  const focusId = searchParams.get("focus")
  const trace = useAdminConversationTraceQuery(conversationId).data
  const [finding, setFinding] = useState(false)
  const [showInfo, setShowInfo] = useState(false)

  const focusMessage = (messageId: string) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.set("focus", messageId)
        return next
      },
      { replace: true }
    )
  }

  // A search result lands on its message.
  const loaded = Boolean(data)
  useEffect(() => {
    if (!loaded || !focusId) return
    document
      .getElementById(`message-${focusId}`)
      ?.scrollIntoView({ block: "center" })
  }, [focusId, loaded])

  const selectAnswer = (messageId: string | null, source?: number) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete("answer")
        next.delete("source")
        if (messageId) next.set("answer", messageId)
        if (source) next.set("source", String(source))
        return next
      },
      { replace: true }
    )
  }

  // A [n] marker or source chip: a web page opens; a document shows its chunk.
  const openCitation = (citation: Citation) => {
    const url = webCitationUrl(citation)
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer")
      return
    }
    const message = data?.messages.find((item) =>
      item.citations?.includes(citation)
    )
    if (message) selectAnswer(message.id, citation.index)
  }

  const listPath = `${ROUTES.adminConversations}${listQuery(searchParams)}`

  const sources = answerId ? (
    <AnswerSourcesPanel
      conversationId={conversationId}
      messageId={answerId}
      onClose={() => selectAnswer(null)}
      onOpenDocument={setOpenDocument}
      runDetails={data?.messages
        .filter((message) => message.id === answerId)
        .map((message) => (
          <ReplyRunDetails data={trace} key={message.id} message={message} />
        ))}
      sourceIndex={sourceIndex}
    />
  ) : null

  return (
    <>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="space-y-2 border-b px-4 py-2.5">
          <div className="flex items-start gap-2">
            <Button
              asChild
              className="md:hidden"
              size="icon-sm"
              variant="ghost"
            >
              <Link aria-label="Danh sách hội thoại" to={listPath}>
                <ArrowLeft aria-hidden="true" />
              </Link>
            </Button>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold">
                {data?.conversation.title || "Hội thoại"}
              </h2>
              {data ? (
                <p className="truncate text-xs text-muted-foreground">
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
                  {formatDateTime(data.conversation.createdAt)}
                  {data.conversation.deletedAt ? " · Đã xoá" : null}
                </p>
              ) : null}
            </div>
            <Button
              aria-expanded={finding}
              aria-label="Tìm trong hội thoại"
              onClick={() => setFinding(!finding)}
              size="icon-sm"
              title="Tìm trong hội thoại"
              variant={finding ? "secondary" : "ghost"}
            >
              <Search aria-hidden="true" />
            </Button>
            <Button
              aria-expanded={showInfo}
              aria-label="Thông tin hội thoại"
              onClick={() => setShowInfo(!showInfo)}
              size="icon-sm"
              title="Thông tin hội thoại"
              variant={showInfo ? "secondary" : "ghost"}
            >
              <Info aria-hidden="true" />
            </Button>
            {canDelete && data && !data.conversation.deletedAt ? (
              <Button
                aria-label="Xoá hội thoại"
                onClick={() => setConfirmingDelete(true)}
                size="icon-sm"
                variant="ghost"
              >
                <Trash2 aria-hidden="true" className="text-destructive" />
              </Button>
            ) : null}
          </div>
          {data && showInfo ? (
            <ConversationStats
              conversation={data.conversation}
              messages={data.messages}
              trace={trace}
            />
          ) : null}
          {data && finding ? (
            <FindInConversation
              messages={data.messages}
              onFind={focusMessage}
            />
          ) : null}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isPending ? (
            <div aria-label="Đang tải hội thoại" className="space-y-3 p-4">
              <Skeleton className="ml-auto h-12 w-2/3 rounded-3xl" />
              <Skeleton className="h-32 rounded-xl" />
            </div>
          ) : error ? (
            <p className="p-4 text-sm text-destructive">
              {getErrorMessage(error)}
            </p>
          ) : data.messages.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Hội thoại chưa có tin nhắn nào.
            </p>
          ) : (
            <ReadOnlyConversation
              header={null}
              messages={data.messages}
              onOpenCitation={openCitation}
              focusedMessageId={focusId}
              onSelectReply={(message) => selectAnswer(message.id)}
              renderReplyFooter={(message) => (
                <ReplyTraceSummary
                  data={trace}
                  message={message}
                  onSelect={() => selectAnswer(message.id)}
                  selected={message.id === answerId}
                />
              )}
              selectedReplyId={answerId}
            />
          )}
        </div>
      </section>

      {isDesktop ? (
        sources ? (
          <aside
            aria-label="Nguồn của câu trả lời"
            className="w-[22rem] shrink-0 border-l bg-muted/20 2xl:w-[26rem]"
          >
            {sources}
          </aside>
        ) : null
      ) : (
        <Sheet
          onOpenChange={(open) => !open && selectAnswer(null)}
          open={sources !== null}
        >
          <SheetContent
            className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
            showCloseButton={false}
          >
            <SheetTitle className="sr-only">Nguồn của câu trả lời</SheetTitle>
            <SheetDescription className="sr-only">
              Các chunk đã dùng và quyền truy cập
            </SheetDescription>
            {sources}
          </SheetContent>
        </Sheet>
      )}

      <CitationDrawer
        citation={openDocument}
        onClose={() => setOpenDocument(null)}
        relatedCitations={
          openDocument && data
            ? sameDocumentCitations(data.messages, openDocument)
            : []
        }
      />

      {confirmingDelete && data ? (
        <ConfirmDeleteDialog
          description={`"${data.conversation.title || "Không có tiêu đề"}" sẽ biến mất khỏi danh sách của người dùng và các liên kết chia sẻ của nó bị thu hồi.`}
          entityLabel="hội thoại"
          isSubmitting={deleteConversation.isPending}
          onConfirm={async () => {
            await deleteConversation.mutateAsync(conversationId)
            setConfirmingDelete(false)
            void navigate(listPath)
          }}
          onOpenChange={setConfirmingDelete}
          title="Xoá hội thoại?"
        />
      ) : null}
    </>
  )
}
