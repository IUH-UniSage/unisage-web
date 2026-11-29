import { Share2 } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { useLocation, useNavigate } from "react-router-dom"

import {
  ActiveConversation,
  NewConversation,
} from "@/features/chat/components/chat-conversation-content"
import {
  DesktopChatHeader,
  MobileChatHeader,
} from "@/features/chat/components/chat-workspace-header"
import {
  CollapsedHistoryRail,
  ConversationHistory,
  type ConversationHistoryProps,
} from "@/features/chat/components/conversation-history"
import { SearchConversationDialog } from "@/features/chat/components/search-conversation-dialog"
import { CitationDrawer } from "@/features/chat/components/citation-drawer"
import { DESKTOP_MEDIA_QUERY, useMediaQuery } from "@/hooks/use-media-query"
import { SourcePanel } from "@/features/chat/components/source-panel"
import { UsageWarningPanel } from "@/features/usage-limits/components/usage-warning-panel"
import { useChatWorkspace } from "@/features/chat/hooks/use-chat-workspace"
import type { Citation } from "@/features/chat/schemas/chat-schemas"
import {
  groupCitationsByDocument,
  latestCitations,
  sameDocumentCitations,
  webCitationUrl,
} from "@/features/chat/utils/citations"
import { ShareConversationDialog } from "@/features/conversations/components/share-conversation-dialog"
import { useAuth } from "@/features/auth/hooks/use-auth"
import type { Conversation } from "@/features/chat/schemas/chat-schemas"
import { cn } from "@/lib/utils"

type ChatPageProps = {
  // A shared-link snapshot (`/share/:token`): rendered in the centre column
  // instead of the live conversation, inside the same shell (history, header).
  sharedContent?: ReactNode
}

export function ChatPage({ sharedContent }: ChatPageProps = {}) {
  const workspace = useChatWorkspace()
  const [sidebarWidth, setSidebarWidth] = useState(260)
  const [isResizing, setIsResizing] = useState(false)
  const [isSearchDialogOpen, setIsSearchDialogOpen] = useState(false)
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null)
  const [sharingConversation, setSharingConversation] =
    useState<Conversation | null>(null)
  // Guest conversations can't be shared (UNISAGE-107 R1).
  const { status: authStatus } = useAuth()
  const canShare = authStatus === "authenticated"
  const shareActiveConversation =
    canShare && workspace.activeConversation
      ? () => setSharingConversation(workspace.activeConversation)
      : undefined
  // On desktop the document opens as a column next to the chat (nothing dimmed, the
  // conversation keeps working); the history sidebar folds away to make room. On
  // smaller screens it slides over the page as a sheet.
  const isDesktop = useMediaQuery(DESKTOP_MEDIA_QUERY)
  // A web-search source opens its page in a new tab; a document opens the drawer.
  // Whether the history was open when the document took its room, so closing the
  // document gives it back instead of leaving the sidebar folded.
  const historyOpenBeforeCitation = useRef<boolean | null>(null)
  const openCitation = (citation: Citation) => {
    const url = webCitationUrl(citation)
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer")
      return
    }
    setActiveCitation(citation)
    if (isDesktop) {
      historyOpenBeforeCitation.current ??= workspace.isHistoryOpen
      workspace.setIsHistoryOpen(false)
    }
  }
  const closeCitation = () => {
    setActiveCitation(null)
    if (historyOpenBeforeCitation.current) workspace.setIsHistoryOpen(true)
    historyOpenBeforeCitation.current = null
  }
  const isCitationColumnOpen = isDesktop && activeCitation !== null
  const relatedCitations = activeCitation
    ? sameDocumentCitations(workspace.messages, activeCitation)
    : []
  const sourceCitations = latestCitations(workspace.messages)
  // Closing the low-usage warning lasts until the page is reloaded.
  const [isUsageWarningDismissed, setIsUsageWarningDismissed] = useState(false)
  const usageWarning = isUsageWarningDismissed ? null : (
    <UsageWarningPanel onDismiss={() => setIsUsageWarningDismissed(true)} />
  )
  const location = useLocation()
  const navigate = useNavigate()
  const hasSentInitialMessage = useRef(false)

  // The home page's search box and "Gợi ý" suggestions navigate here with
  // the typed question in router state (they can't send it themselves -
  // sending requires an active conversation, which only this page's
  // useChatWorkspace instance creates). Fire it once, then clear the state
  // so a back-navigation or refresh doesn't resend it.
  useEffect(() => {
    const state = location.state as { initialMessage?: string } | null
    const initialMessage = state?.initialMessage
    if (!initialMessage || hasSentInitialMessage.current) return

    hasSentInitialMessage.current = true
    navigate(location.pathname, { replace: true, state: null })
    void workspace.sendMessage(initialMessage)
    // Only ever reacts to the initial location.state; workspace/navigate
    // identity churn shouldn't retrigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state])

  // Keyboard shortcuts: Ctrl+K (Search) and Ctrl+Shift+O (New Chat)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+K or Cmd+K -> Open Search Dialog
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault()
        setIsSearchDialogOpen((prev) => !prev)
      }

      // Ctrl+Shift+O or Cmd+Shift+O -> Start New Conversation
      if (
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === "o"
      ) {
        event.preventDefault()
        workspace.startNewConversation()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [workspace])

  const historyProps: ConversationHistoryProps = {
    activeConversationId: workspace.activeConversationId,
    conversations: workspace.conversations,
    onClose: () => workspace.setIsHistoryOpen(false),
    isDeletingAllConversations: workspace.isDeletingAllConversations,
    // Guests can't delete server-side (owner-only endpoint), same as sharing.
    onDeleteAllConversations: canShare
      ? workspace.deleteAllConversations
      : undefined,
    onDeleteConversation: workspace.deleteConversation,
    onNewConversation: workspace.startNewConversation,
    onOpenSearch: () => setIsSearchDialogOpen(true),
    onSelectConversation: workspace.selectConversation,
    onShareConversation: canShare ? setSharingConversation : undefined,
    onTogglePinConversation: canShare
      ? workspace.togglePinConversation
      : undefined,
  }

  const startResizing = (mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault()
    setIsResizing(true)

    const handleMouseMove = (mouseMoveEvent: MouseEvent) => {
      const newWidth = mouseMoveEvent.clientX
      if (newWidth < 140) {
        workspace.setIsHistoryOpen(false)
      } else {
        if (!workspace.isHistoryOpen) {
          workspace.setIsHistoryOpen(true)
        }
        setSidebarWidth(Math.min(Math.max(newWidth, 220), 450))
      }
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      window.removeEventListener("mousemove", handleMouseMove)
      window.removeEventListener("mouseup", handleMouseUp)
    }

    window.addEventListener("mousemove", handleMouseMove)
    window.addEventListener("mouseup", handleMouseUp)
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <MobileChatHeader
        onShare={shareActiveConversation}
        renderHistory={(closeSheet) => (
          <ConversationHistory
            {...historyProps}
            onClose={closeSheet}
            onNewConversation={() => {
              closeSheet()
              workspace.startNewConversation()
            }}
            onSelectConversation={(id) => {
              closeSheet()
              workspace.selectConversation(id)
            }}
          />
        )}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar with Resizable Drag Handle (<->) */}
        <aside
          className={cn(
            "relative hidden h-full min-h-0 shrink-0 flex-col overflow-hidden border-r border-border/40 bg-secondary/40 transition-[width] duration-150 select-none xl:flex dark:border-white/[0.06] dark:bg-muted/15",
            isResizing && "transition-none"
          )}
          style={{
            width: workspace.isHistoryOpen ? `${sidebarWidth}px` : "56px",
          }}
        >
          {workspace.isHistoryOpen ? (
            <ConversationHistory {...historyProps} />
          ) : (
            <CollapsedHistoryRail
              activeConversationId={workspace.activeConversationId}
              onExpand={() => workspace.setIsHistoryOpen(true)}
              onNewConversation={workspace.startNewConversation}
              onOpenSearch={() => setIsSearchDialogOpen(true)}
            />
          )}

          {/* Drag Resize Border (<-> cursor on hover) */}
          <div
            aria-hidden="true"
            className={cn(
              "group absolute top-0 -right-1 z-20 h-full w-2.5 cursor-col-resize hover:bg-primary/20",
              isResizing && "bg-primary/30"
            )}
            onMouseDown={startResizing}
            title="Kéo để thay đổi kích thước thanh bên"
          >
            <div className="absolute top-0 right-1 h-full w-0.5 group-hover:bg-primary/50" />
          </div>
        </aside>

        {/* Center Main Chat Area */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
          <DesktopChatHeader
            activeConversation={workspace.activeConversation}
            isSourcesOpen={workspace.isSourcesOpen && !isCitationColumnOpen}
            onOpenSources={() => {
              closeCitation()
              workspace.setIsSourcesOpen(true)
            }}
            onShare={shareActiveConversation}
            sourceCount={groupCitationsByDocument(sourceCitations).length}
          />

          <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
            {sharedContent ? (
              sharedContent
            ) : workspace.activeConversationId ? (
              <ActiveConversation
                clarification={{
                  errors: workspace.clarificationErrors,
                  isAwaitingPreviousAnswer: workspace.isAwaitingPreviousAnswer,
                  isCancelling: workspace.isCancellingClarification,
                  onCancel: () => void workspace.cancelClarification(),
                  onSubmit: (submission) =>
                    void workspace.submitClarification(submission),
                  openPanel: workspace.openPanel,
                }}
                isSending={workspace.isSendingMessage}
                isStreaming={workspace.isStreaming}
                messages={workspace.messages}
                notice={
                  workspace.activeConversation?.sourceShareId ? (
                    <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                      <Share2 aria-hidden="true" className="size-3.5" />
                      Tiếp tục từ hội thoại được chia sẻ
                    </p>
                  ) : null
                }
                onOpenCitation={openCitation}
                onSendMessage={workspace.sendMessage}
                onStopGenerating={workspace.stopGenerating}
                turnProgress={workspace.turnProgress}
                usageWarning={usageWarning}
              />
            ) : (
              <NewConversation
                isSending={workspace.isSendingMessage}
                onSendMessage={workspace.sendMessage}
                usageWarning={usageWarning}
              />
            )}
          </section>
        </div>

        {/* Right column: the open document (desktop) or the source list */}
        {isCitationColumnOpen ? (
          <CitationDrawer
            citation={activeCitation}
            inline
            onClose={closeCitation}
            relatedCitations={relatedCitations}
          />
        ) : workspace.isSourcesOpen ? (
          <SourcePanel
            citations={sourceCitations}
            onClose={() => workspace.setIsSourcesOpen(false)}
            onOpenCitation={openCitation}
            width={sidebarWidth}
          />
        ) : null}
      </div>

      {/* Smaller screens: the document slides over the page instead */}
      <CitationDrawer
        citation={isDesktop ? null : activeCitation}
        onClose={closeCitation}
        relatedCitations={relatedCitations}
      />

      <ShareConversationDialog
        conversation={sharingConversation}
        onOpenChange={(open) => {
          if (!open) setSharingConversation(null)
        }}
      />

      {/* Search Dialog Modal (Exact ChatGPT Command Palette) */}
      <SearchConversationDialog
        conversations={workspace.conversations}
        isOpen={isSearchDialogOpen}
        onClose={() => setIsSearchDialogOpen(false)}
        onSelectConversation={workspace.selectConversation}
      />
    </div>
  )
}
