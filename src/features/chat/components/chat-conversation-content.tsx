import { Check, Copy } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useRef, useState } from "react"

import { BrandMark } from "@/components/shared/brand/brand-mark"
import { MarkdownRenderer } from "@/components/shared/markdown-renderer"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { useHeightVariable } from "@/hooks/use-height-variable"
import { useKeepScrolledToBottom } from "@/hooks/use-keep-scrolled-to-bottom"
import { CalculationFeedback } from "@/features/chat/components/calculation-feedback"
import {
  ChatComposer,
  ChatDisclaimer,
} from "@/features/chat/components/chat-composer"
import {
  AnsweredClarificationCard,
  CancelledClarificationCard,
} from "@/features/chat/components/clarification/answered-clarification-card"
import {
  ClarificationPanel,
  type ClarificationSubmitPayload,
} from "@/features/chat/components/clarification/clarification-panel"
import { CitationChips } from "@/features/chat/components/citation-chips"
import { GroundingWarning } from "@/features/chat/components/grounding-warning"
import { LegacyAskUserFormNotice } from "@/features/chat/components/legacy-ask-user-form-notice"
import type { Citation, Message } from "@/features/chat/schemas/chat-schemas"
import {
  type OpenPanel,
  readAnsweredCard,
  readClarification,
} from "@/features/chat/utils/clarification-state"
import {
  readCalculationFeedback,
  readFeedbackItems,
} from "@/features/chat/utils/calculation-feedback"
import { readGrounding } from "@/features/chat/utils/grounding"
import { stripLegacyAskUserForm } from "@/features/chat/utils/legacy-ask-user-form"
import {
  ElapsedTime,
  TurnProgressIndicator,
} from "@/features/chat/components/turn-progress"
import type { TurnProgress } from "@/features/chat/hooks/use-turn-progress"
import {
  groupCitationsByDocument,
  markerNumbers,
  stripTrailingSourceLine,
  thinCitationMarkers,
} from "@/features/chat/utils/citations"
import { formatResponseTime } from "@/features/chat/utils/turn-progress"
import { findQuestionBefore } from "@/features/chat/utils/question-before"
import { ReportMessageButton } from "@/features/support-tickets/components/report-message-button"

const PENDING_STATUSES = new Set(["PENDING", "STREAMING"])

type ActiveConversationProps = {
  clarification: {
    errors: Record<string, string>
    isAwaitingPreviousAnswer: boolean
    isCancelling: boolean
    onCancel: () => void
    onSubmit: (
      payload: ClarificationSubmitPayload & { panel: OpenPanel["panel"] }
    ) => void
    openPanel: OpenPanel | null
  }
  isSending: boolean
  isStreaming: boolean
  messages: Message[]
  /** A small line above the first message (e.g. a copy of a shared conversation). */
  notice?: ReactNode
  onOpenCitation: (citation: Citation) => void
  onSendMessage: (content: string) => void
  onStopGenerating: () => void
  /** The in-flight turn's clock and status, shown in its assistant bubble. */
  turnProgress: TurnProgress | null
  usageWarning?: ReactNode
}

export function ActiveConversation({
  clarification,
  isSending,
  isStreaming,
  messages,
  notice,
  onOpenCitation,
  onSendMessage,
  onStopGenerating,
  turnProgress,
  usageWarning,
}: ActiveConversationProps) {
  const { openPanel } = clarification
  const lastMessage = messages.at(-1)
  const isWaitingForReply =
    isSending ||
    (lastMessage ? PENDING_STATUSES.has(lastMessage.status) : false)
  // Follows the latest message (an answer streaming in, the keyboard opening)
  // while the reader is at the end.
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  useKeepScrolledToBottom(scrollAreaRef)
  // The composer floats over the messages (they scroll behind it and fade out
  // above it, like ChatGPT); the messages leave room for its current height.
  const conversationRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLDivElement>(null)
  useHeightVariable(composerRef, conversationRef, "--composer-height")

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      ref={conversationRef}
    >
      <ScrollArea className="min-h-0 flex-1" ref={scrollAreaRef}>
        <div className="mx-auto max-w-3xl space-y-7 px-4 pt-6 pb-[calc(var(--composer-height,8rem)+1rem)] md:px-8 md:pt-10">
          {notice}
          <ConversationMessages
            isSending={isSending}
            isStreaming={isStreaming}
            messages={messages}
            onOpenCitation={onOpenCitation}
            turnProgress={turnProgress}
          />
          {isSending && !messages.length ? (
            <p className="text-sm text-muted-foreground">Đang gửi...</p>
          ) : null}
        </div>
      </ScrollArea>
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-background from-75% to-transparent pt-8 *:pointer-events-auto"
        ref={composerRef}
      >
        {usageWarning}
        {openPanel ? (
          // The panel takes the composer's place (same container and width): the
          // student answers or cancels it before asking anything else.
          <div className="px-4 py-3 md:px-6">
            <ClarificationPanel
              busy={clarification.isCancelling || isSending}
              key={openPanel.panel.panel_id}
              onCancel={clarification.onCancel}
              onSubmit={(payload) =>
                clarification.onSubmit({ ...payload, panel: openPanel.panel })
              }
              panel={openPanel.panel}
              serverErrors={clarification.errors}
            />
            <ChatDisclaimer />
          </div>
        ) : (
          <ChatComposer
            // 4093 keeps it locked while the previous answer is still processed.
            disabled={
              isWaitingForReply || clarification.isAwaitingPreviousAnswer
            }
            isStreaming={isStreaming}
            onStop={onStopGenerating}
            onSubmit={onSendMessage}
          />
        )}
      </div>
    </div>
  )
}

type ConversationMessagesProps = {
  isSending?: boolean
  isStreaming?: boolean
  messages: Message[]
  onOpenCitation: (citation: Citation) => void
  /**
   * A shared snapshot (`/share/:token`): replies keep their citations and copy
   * button, but no calculation feedback and no report button.
   */
  readOnly?: boolean
  turnProgress?: TurnProgress | null
} & ReplySelection

/** Lets the reader pick a reply (the admin's source inspector). */
type ReplySelection = {
  focusedMessageId?: string | null
  onSelectReply?: (message: Message) => void
  /** Under each reply; replaces the plain "Xem nguồn" button. */
  renderReplyFooter?: (message: Message) => ReactNode
  selectedReplyId?: string | null
}

function ConversationMessages({
  isSending = false,
  isStreaming = false,
  messages,
  onOpenCitation,
  onSelectReply,
  focusedMessageId = null,
  renderReplyFooter,
  readOnly = false,
  selectedReplyId = null,
  turnProgress = null,
}: ConversationMessagesProps) {
  const latestReplyIndex = messages.findLastIndex(
    (message) => message.role === "ASSISTANT" && message.status === "COMPLETED"
  )

  return (
    <>
      {messages.map((message, index) =>
        message.role === "USER" ? (
          <div
            className={cn(
              "group flex animate-in flex-col items-end gap-1.5 duration-300 fade-in slide-in-from-bottom-2",
              message.id === focusedMessageId &&
                "rounded-3xl ring-2 ring-knowledge"
            )}
            id={`message-${message.id}`}
            key={message.id}
          >
            <UserTurn message={message} previous={messages[index - 1]} />
          </div>
        ) : (
          <div
            className={cn(
              "group w-full animate-in space-y-2 py-1 duration-300 fade-in slide-in-from-bottom-2",
              onSelectReply &&
                "-mx-3 cursor-pointer rounded-xl px-3 transition-colors hover:bg-muted/50",
              message.id === selectedReplyId &&
                "bg-muted/60 ring-2 ring-primary/40",
              message.id === focusedMessageId && "ring-2 ring-knowledge"
            )}
            id={`message-${message.id}`}
            key={message.id}
            onClick={
              onSelectReply
                ? (event) => {
                    // Links and buttons inside the reply keep their own action.
                    const target = event.target as Element
                    if (!target.closest("a, button, summary, pre, ol"))
                      onSelectReply(message)
                  }
                : undefined
            }
          >
            {PENDING_STATUSES.has(message.status) && !message.content ? (
              turnProgress?.messageId === message.id ? (
                <TurnProgressIndicator progress={turnProgress} />
              ) : (
                <div className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
                  <span className="animate-pulse">Đang suy nghĩ...</span>
                </div>
              )
            ) : message.status === "ERROR" ? (
              <>
                {/* What streamed before the failure stays readable. */}
                {message.content ? (
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                    {message.content}
                  </p>
                ) : null}
                <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {message.errorMessage ??
                    "Không thể tạo câu trả lời. Vui lòng thử lại."}
                </div>
              </>
            ) : !message.content && !readClarification(message) ? (
              <p className="text-sm text-muted-foreground italic">
                Đã dừng tạo câu trả lời.
              </p>
            ) : (
              <AssistantReply
                content={message.content}
                isLatest={index === latestReplyIndex}
                message={message}
                onOpenCitation={onOpenCitation}
                questionText={findQuestionBefore(messages, index)}
                isGenerating={
                  PENDING_STATUSES.has(message.status) ||
                  (isStreaming && index === messages.length - 1)
                }
                // Ids are only the server's once the stream is done and
                // the messages are refetched.
                readOnly={readOnly}
                reportDisabled={
                  isSending || isStreaming || message.status !== "COMPLETED"
                }
              />
            )}
            {renderReplyFooter?.(message)}
            {/* The clock keeps running while the answer streams in. */}
            {turnProgress?.messageId === message.id && message.content ? (
              <ElapsedTime
                className="block text-xs text-muted-foreground"
                startedAt={turnProgress.startedAt}
              />
            ) : null}
          </div>
        )
      )}
    </>
  )
}

type ReadOnlyConversationProps = {
  /** Shown above the first message (the snapshot banner). */
  header?: ReactNode
  messages: Message[]
  onOpenCitation: (citation: Citation) => void
} & ReplySelection

/**
 * A conversation without composer, clarification panel, feedback or report
 * buttons: the snapshot of a shared link (UNISAGE-107).
 */
export function ReadOnlyConversation({
  header,
  messages,
  onOpenCitation,
  focusedMessageId,
  onSelectReply,
  renderReplyFooter,
  selectedReplyId,
}: ReadOnlyConversationProps) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-7 px-4 pt-6 pb-10 md:px-8 md:pt-10">
      {header}
      <ConversationMessages
        messages={messages}
        onOpenCitation={onOpenCitation}
        focusedMessageId={focusedMessageId}
        onSelectReply={onSelectReply}
        readOnly
        renderReplyFooter={renderReplyFooter}
        selectedReplyId={selectedReplyId}
      />
    </div>
  )
}

// A submit turn of the question panel renders as the bordered answer card;
// any other USER message stays a plain bubble.
function UserTurn({
  message,
  previous,
}: {
  message: Message
  previous: Message | undefined
}) {
  const answers = readAnsweredCard(message)
  if (!answers) {
    return (
      <div className="max-w-[85%] rounded-3xl bg-secondary px-5 py-3 text-[15px] leading-6 font-normal text-secondary-foreground shadow-2xs md:max-w-[75%]">
        <MarkdownRenderer content={message.content} />
      </div>
    )
  }

  const previousPanel =
    previous?.role === "ASSISTANT"
      ? (readClarification(previous)?.panel ?? null)
      : null
  return (
    <div className="w-full max-w-[92%] md:max-w-[75%]">
      <AnsweredClarificationCard answers={answers} panel={previousPanel} />
    </div>
  )
}

type AssistantReplyProps = {
  content: string
  // Still being written: the copy and report buttons wait for the whole answer.
  isGenerating: boolean
  // Only the newest reply carries tour anchors, so the reply tour points at
  // what the student just read rather than the top of a long thread.
  isLatest: boolean
  message: Message
  onOpenCitation: (citation: Citation) => void
  questionText: string | null
  readOnly: boolean
  reportDisabled: boolean
}

function AssistantReply({
  content,
  isGenerating,
  isLatest,
  message,
  onOpenCitation,
  questionText,
  readOnly,
  reportDisabled,
}: AssistantReplyProps) {
  const { form: legacyForm, text } = stripLegacyAskUserForm(content)
  const clarification = readClarification(message)
  const feedbackItems = readOnly ? [] : readFeedbackItems(message)
  const feedback = readCalculationFeedback(message)
  const citations = message.citations ?? []
  const numbers = markerNumbers(groupCitationsByDocument(citations))
  // Sources are listed by the app (chips, panel), so a model-written "Nguồn: …" line
  // goes, and a document cited on every bullet keeps one marker per run of lines.
  const shownText = citations.length
    ? thinCitationMarkers(stripTrailingSourceLine(text), numbers)
    : text
  const grounding = readGrounding(message)
  const openSource = (index: number) => {
    const citation = citations.find((item) => item.index === index)
    if (citation) onOpenCitation(citation)
  }

  return (
    <>
      <div className="w-full">
        <MarkdownRenderer
          citationMarkers={
            citations.length
              ? {
                  indexes: citations.map((citation) => citation.index),
                  numbers,
                  onSelect: openSource,
                }
              : undefined
          }
          content={shownText}
        />
      </div>
      {grounding ? (
        <GroundingWarning
          grounding={grounding}
          numbers={numbers}
          onOpenSource={openSource}
        />
      ) : null}
      {feedbackItems.length ? (
        // One Đúng/Sai row per AI-computed result, in `items` order.
        <div className="space-y-2">
          {feedbackItems.map((item) => (
            <CalculationFeedback
              conversationId={message.conversationId}
              current={feedback[item.item_id]}
              disabled={reportDisabled}
              item={item}
              key={item.item_id}
              messageId={message.id}
            />
          ))}
        </div>
      ) : null}
      {citations.length ? (
        <div
          {...(isLatest ? tourAnchor(TOUR_ANCHORS.chatReplyCitations) : {})}
          // The live chat lists sources in the side panel on desktop; chips are for
          // smaller screens (and the shared snapshot, which has no panel).
          className={readOnly ? undefined : "xl:hidden"}
        >
          <CitationChips
            citations={citations}
            onOpenCitation={onOpenCitation}
          />
        </div>
      ) : null}
      {legacyForm ? <LegacyAskUserFormNotice form={legacyForm} /> : null}
      {clarification?.status === "cancelled" ? (
        <CancelledClarificationCard panel={clarification.panel} />
      ) : null}
      {isGenerating ? null : (
        <div
          {...(isLatest ? tourAnchor(TOUR_ANCHORS.chatReplyActions) : {})}
          className="flex items-center gap-1"
        >
          <CopyMessageButton content={text} />
          {readOnly ? null : (
            <ReportMessageButton
              disabled={reportDisabled}
              message={message}
              questionText={questionText}
            />
          )}
          {message.responseTimeMs != null ? (
            // Pushed to the row's right edge, under the end of the answer.
            <span
              className="ml-auto text-xs text-muted-foreground tabular-nums"
              title="Thời gian từ lúc gửi câu hỏi tới khi trả lời xong"
            >
              {formatResponseTime(message.responseTimeMs)}
            </span>
          ) : null}
        </div>
      )}
    </>
  )
}

function CopyMessageButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <Button
      aria-label={copied ? "Đã chép" : "Sao chép"}
      className="size-7 text-muted-foreground hover:text-foreground"
      onClick={() => void handleCopy()}
      size="icon"
      title={copied ? "Đã chép" : "Sao chép"}
      variant="ghost"
    >
      {copied ? (
        <Check className="size-4 text-emerald-500" />
      ) : (
        <Copy className="size-4" />
      )}
    </Button>
  )
}

type NewConversationProps = {
  isSending: boolean
  onSendMessage: (content: string) => void
  usageWarning?: ReactNode
}

export function NewConversation({
  isSending,
  onSendMessage,
  usageWarning,
}: NewConversationProps) {
  return (
    <div className="chat-empty-ambient flex min-h-0 flex-1 flex-col px-4 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:items-center md:justify-center md:py-8">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center md:flex-none">
        <BrandMark className="size-14 md:size-16" />
        <h2 className="mt-4 text-lg font-semibold tracking-tight text-primary md:mt-5 md:text-xl dark:text-info">
          Bắt đầu cuộc trò chuyện mới
        </h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground md:max-w-md">
          Đặt câu hỏi về quy định học tập, thủ tục sinh viên hoặc các tài liệu
          trong thư viện tri thức.
        </p>
      </div>
      <div className="w-full shrink-0 md:mt-8 md:max-w-3xl">
        {usageWarning}
        <ChatComposer centered disabled={isSending} onSubmit={onSendMessage} />
      </div>
    </div>
  )
}
