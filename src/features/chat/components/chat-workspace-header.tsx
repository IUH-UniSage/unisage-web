import { House, PanelLeftOpen, Share2, Sparkles } from "lucide-react"
import { type ReactNode, useState } from "react"
import { Link } from "react-router-dom"

import { BrandMark } from "@/components/shared/brand/brand-mark"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ROUTES } from "@/constants/paths"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { ClientTourButton } from "@/features/product-tour"
import type { Conversation } from "@/features/chat/schemas/chat-schemas"

type MobileChatHeaderProps = {
  // The history gets the function that closes the sheet: its own close button,
  // picking a conversation and starting a new one all close it (it covers the chat).
  renderHistory: (closeSheet: () => void) => ReactNode
  /** Shares the open conversation; absent when there is nothing to share. */
  onShare?: () => void
}

export function MobileChatHeader({
  onShare,
  renderHistory,
}: MobileChatHeaderProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)

  return (
    <header className="flex h-14 shrink-0 items-center border-b bg-card px-2.5 xl:hidden dark:border-white/[0.06]">
      <Sheet onOpenChange={setIsHistoryOpen} open={isHistoryOpen}>
        <SheetTrigger asChild>
          <Button
            {...tourAnchor(TOUR_ANCHORS.chatHistoryToggle)}
            aria-label="Mở lịch sử trò chuyện"
            size="icon"
            variant="ghost"
          >
            <PanelLeftOpen aria-hidden="true" className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          // Full screen on a phone (the list needs the whole width to be usable),
          // a side panel from tablet width up.
          className="gap-0 border-r-0 p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] data-[side=left]:w-full data-[side=left]:sm:max-w-sm data-[side=left]:sm:border-r"
          showCloseButton={false}
          side="left"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Lịch sử trò chuyện</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1">
            {renderHistory(() => setIsHistoryOpen(false))}
          </div>
        </SheetContent>
      </Sheet>

      <Link
        aria-label="Trang chủ UniSage"
        className="ml-2 flex items-center gap-2 rounded-lg"
        to={ROUTES.home}
      >
        <BrandMark className="size-7" />
        <span className="text-base font-bold tracking-tight text-foreground">
          UniSage
        </span>
      </Link>

      <div className="ml-auto flex items-center gap-1">
        <Button asChild size="icon" variant="ghost">
          <Link aria-label="Về trang chủ" to={ROUTES.home}>
            <House aria-hidden="true" className="size-5" />
          </Link>
        </Button>
        {onShare ? <ShareButton compact onClick={onShare} /> : null}
        <ClientTourButton pathname={ROUTES.chat} />
        <ThemeToggle />
      </div>
    </header>
  )
}

type DesktopChatHeaderProps = {
  activeConversation: Conversation | null
  sourceCount: number
  isSourcesOpen: boolean
  onOpenSources: () => void
  /** Shares the open conversation; absent for guests (spec R1). */
  onShare?: () => void
}

export function DesktopChatHeader({
  activeConversation,
  sourceCount,
  isSourcesOpen,
  onOpenSources,
  onShare,
}: DesktopChatHeaderProps) {
  return (
    <header className="hidden h-14 shrink-0 items-center justify-between px-4 xl:flex">
      <Button
        asChild
        className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-primary hover:bg-secondary hover:text-primary dark:text-info"
        size="sm"
        variant="ghost"
      >
        <Link to={ROUTES.home}>
          <House aria-hidden="true" className="size-4" />
          <span>Trang chủ</span>
        </Link>
      </Button>

      {/* Right actions: Open Sources button (when closed) + ThemeToggle (no ... icon) */}
      <div className="flex items-center gap-2">
        {!isSourcesOpen && activeConversation ? (
          <Button
            {...tourAnchor(TOUR_ANCHORS.chatSources)}
            aria-label="Mở nguồn tham chiếu"
            className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={onOpenSources}
            size="sm"
            variant="ghost"
          >
            <Sparkles className="size-3.5 text-knowledge" />
            <span>Nguồn tham chiếu</span>
            <Badge className="ml-0.5 size-4 justify-center rounded-full bg-muted p-0 text-[10px] leading-none text-muted-foreground">
              {sourceCount}
            </Badge>
          </Button>
        ) : null}

        {onShare && activeConversation ? (
          <ShareButton onClick={onShare} />
        ) : null}

        <ClientTourButton pathname={ROUTES.chat} />
        <ThemeToggle />
      </div>
    </header>
  )
}

function ShareButton({
  compact = false,
  onClick,
}: {
  compact?: boolean
  onClick: () => void
}) {
  return compact ? (
    <Button
      aria-label="Chia sẻ đoạn chat"
      onClick={onClick}
      size="icon"
      variant="ghost"
    >
      <Share2 aria-hidden="true" className="size-5" />
    </Button>
  ) : (
    <Button
      aria-label="Chia sẻ đoạn chat"
      className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
      onClick={onClick}
      size="sm"
      variant="ghost"
    >
      <Share2 aria-hidden="true" className="size-3.5" />
      <span>Chia sẻ</span>
    </Button>
  )
}
