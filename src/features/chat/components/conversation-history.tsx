import {
  HelpCircle,
  Home,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogIn,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  Search,
  Share2,
  SquarePen,
  Trash2,
  UserRound,
} from "lucide-react"
import { useRef, useState, type MouseEvent } from "react"
import { Link, useNavigate } from "react-router-dom"

import { BrandMark } from "@/components/shared/brand/brand-mark"
import { ConfirmDeleteDialog } from "@/components/shared/dialog/confirm-delete-dialog"
import { UserAvatar } from "@/components/shared/navigation/user-avatar"
import { LoginRequiredDialog } from "@/components/shared/dialog/login-required-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { chatConversationPath, ROUTES } from "@/constants/paths"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { useAuth } from "@/features/auth/hooks/use-auth"
import type { Conversation } from "@/features/chat/schemas/chat-schemas"
import { splitPinned } from "@/features/chat/utils/conversation-list"
import { ChangePasswordDialog } from "@/features/profile/components/change-password-dialog"
import { cn } from "@/lib/utils"

export type ConversationHistoryProps = {
  activeConversationId: string | null
  conversations: Conversation[]
  isDeletingAllConversations?: boolean
  onClose?: () => void
  /**
   * Signed-in users only ("Xóa tất cả" next to "Gần đây"). Rejects on failure
   * so the confirm dialog stays open to retry.
   */
  onDeleteAllConversations?: () => Promise<void>
  onDeleteConversation: (id: string) => void
  onNewConversation: () => void
  onOpenSearch: () => void
  onSelectConversation: (id: string) => void
  /** Signed-in users only: guest conversations can't be shared (spec R1). */
  onShareConversation?: (conversation: Conversation) => void
  /** Signed-in users only: pins to / unpins from the "Đã ghim" section. */
  onTogglePinConversation?: (conversation: Conversation) => void
}

type CollapsedHistoryRailProps = {
  activeConversationId: string | null
  onExpand: () => void
  onNewConversation: () => void
  onOpenSearch: () => void
}

export function CollapsedHistoryRail({
  activeConversationId,
  onExpand,
  onNewConversation,
  onOpenSearch,
}: CollapsedHistoryRailProps) {
  const { session, status } = useAuth()
  const isGuest = status === "unauthenticated"
  const [isLoginOpen, setIsLoginOpen] = useState(false)

  return (
    <TooltipProvider delayDuration={150}>
      <LoginRequiredDialog
        onOpenChange={setIsLoginOpen}
        open={isLoginOpen}
        prompt={{
          action: "Đăng nhập để lưu lịch sử",
          description: "Giữ lại các đoạn chat và xem nguồn tài liệu chi tiết.",
          title: "Đừng để mất cuộc trò chuyện",
        }}
      />
      <div className="flex h-full min-h-0 flex-col items-center justify-between py-3">
        {/* Top action icons (Exact ChatGPT collapsed rail with hover morph) */}
        <div className="flex flex-col items-center gap-2">
          {/* Logo morphs to PanelLeftOpen on hover with Tooltip */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                aria-label="Mở thanh bên"
                className="group relative size-9 cursor-pointer rounded-xl text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                onClick={onExpand}
                size="icon"
                variant="ghost"
              >
                <BrandMark className="size-6 transition-transform duration-150 group-hover:hidden" />
                <PanelLeftOpen
                  aria-hidden="true"
                  className="hidden size-5 text-foreground group-hover:block"
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent
              className="rounded-full px-3.5 py-1.5 text-xs font-medium shadow-xl"
              side="right"
              sideOffset={8}
            >
              <span>Mở thanh bên</span>
            </TooltipContent>
          </Tooltip>

          {/* New Chat with Shortcut Badge (Active when on new chat page) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                {...tourAnchor(TOUR_ANCHORS.chatNewConversation)}
                aria-label="Đoạn chat mới (Ctrl + Shift + O)"
                className={cn(
                  "size-9 cursor-pointer rounded-xl transition-colors",
                  !activeConversationId
                    ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                )}
                onClick={onNewConversation}
                size="icon"
                variant="ghost"
              >
                <SquarePen aria-hidden="true" className="size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent
              className="flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium shadow-xl"
              side="right"
              sideOffset={8}
            >
              <span>Đoạn chat mới</span>
              <kbd className="rounded-full bg-background/20 px-2 py-0.5 text-[10px] font-semibold text-background/80">
                Ctrl + Shift + O
              </kbd>
            </TooltipContent>
          </Tooltip>

          {/* Search opens ChatGPT-style Search Dialog with Shortcut Badge */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                {...tourAnchor(TOUR_ANCHORS.chatSearch)}
                aria-label="Tìm kiếm (Ctrl + K)"
                className="size-9 cursor-pointer rounded-xl text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                onClick={onOpenSearch}
                size="icon"
                variant="ghost"
              >
                <Search aria-hidden="true" className="size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent
              className="flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium shadow-xl"
              side="right"
              sideOffset={8}
            >
              <span>Tìm kiếm</span>
              <kbd className="rounded-full bg-background/20 px-2 py-0.5 text-[10px] font-semibold text-background/80">
                Ctrl + K
              </kbd>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Bottom User Avatar with Tooltip */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              {...tourAnchor(
                isGuest
                  ? TOUR_ANCHORS.chatGuestSignIn
                  : TOUR_ANCHORS.chatAccount
              )}
              aria-label={isGuest ? "Đăng nhập" : "Tài khoản người dùng"}
              className={cn(
                "size-9 cursor-pointer p-0",
                isGuest
                  ? "rounded-xl text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  : "rounded-full"
              )}
              onClick={isGuest ? () => setIsLoginOpen(true) : onExpand}
              size="icon"
              variant="ghost"
            >
              {isGuest ? (
                <LogIn aria-hidden="true" className="size-5" />
              ) : (
                <UserAvatar
                  avatarUrl={session?.avatarUrl}
                  className="size-7"
                  fullName={session?.fullName}
                />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent
            className="rounded-full px-3.5 py-1.5 text-xs font-medium shadow-xl"
            side="right"
            sideOffset={8}
          >
            <span>
              {isGuest ? "Đăng nhập" : (session?.fullName ?? "Tài khoản")}
            </span>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}

export function ConversationHistory({
  activeConversationId,
  conversations,
  isDeletingAllConversations = false,
  onClose,
  onDeleteAllConversations,
  onDeleteConversation,
  onNewConversation,
  onOpenSearch,
  onSelectConversation,
  onShareConversation,
  onTogglePinConversation,
}: ConversationHistoryProps) {
  const { logout, session, status } = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false)
  const [isDeleteAllOpen, setIsDeleteAllOpen] = useState(false)
  const isGuest = status === "unauthenticated"
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const canDeleteAll =
    !isGuest && !!onDeleteAllConversations && conversations.length > 0
  const { pinned, recent } = splitPinned(conversations)

  const confirmDeleteAll = async () => {
    if (!onDeleteAllConversations) return
    try {
      await onDeleteAllConversations()
      setIsDeleteAllOpen(false)
    } catch {
      // Toasted by the mutation; keep the dialog open to retry.
    }
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      await navigate(ROUTES.home, { replace: true })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-secondary/40 xl:bg-transparent dark:bg-muted/15 xl:dark:bg-transparent">
      <LoginRequiredDialog
        onOpenChange={setIsLoginOpen}
        open={isLoginOpen}
        prompt={{
          action: "Đăng nhập để lưu lịch sử",
          description: "Giữ lại các đoạn chat và xem nguồn tài liệu chi tiết.",
          title: "Đừng để mất cuộc trò chuyện",
        }}
      />
      {/* Top Header: Brand + Search dialog trigger + Close (Unified 10px container padding, 8px inner padding) */}
      <div className="flex h-14 shrink-0 items-center justify-between px-2.5">
        <Link
          aria-label="Trang chủ UniSage"
          className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-sm font-semibold tracking-tight transition-opacity hover:opacity-80"
          to={ROUTES.home}
        >
          <BrandMark className="size-6 shrink-0" />
          <span className="text-base font-bold tracking-tight text-foreground">
            UniSage
          </span>
        </Link>

        <div className="flex items-center gap-0.5">
          <Button
            {...tourAnchor(TOUR_ANCHORS.chatSearch)}
            aria-label="Tìm kiếm cuộc trò chuyện (Ctrl+K)"
            className="size-8 cursor-pointer rounded-lg text-muted-foreground hover:text-foreground"
            onClick={onOpenSearch}
            size="icon"
            variant="ghost"
          >
            <Search aria-hidden="true" className="size-4" />
          </Button>

          {onClose ? (
            <Button
              aria-label="Thu gọn thanh bên"
              className="size-8 cursor-pointer rounded-lg text-muted-foreground hover:text-foreground"
              onClick={onClose}
              size="icon"
              variant="ghost"
            >
              <PanelLeftClose aria-hidden="true" className="size-5" />
            </Button>
          ) : null}
        </div>
      </div>

      {/* New chat button (Exact same 10px container, 8px inner padding) */}
      <div className="shrink-0 px-2.5 py-1">
        <Button
          {...tourAnchor(TOUR_ANCHORS.chatNewConversation)}
          className={cn(
            "h-10 w-full cursor-pointer justify-start gap-2.5 rounded-xl px-2 text-sm font-medium transition-colors",
            !activeConversationId
              ? "bg-secondary font-medium text-secondary-foreground hover:bg-secondary/80"
              : "text-foreground/80 hover:bg-neutral-200/50 hover:text-foreground dark:text-neutral-300 dark:hover:bg-neutral-800/50 dark:hover:text-white"
          )}
          onClick={onNewConversation}
          variant="ghost"
        >
          <SquarePen aria-hidden="true" className="size-5 shrink-0" />
          <span>Đoạn chat mới</span>
        </Button>
      </div>

      {/* Conversations list - only this section scrolls */}
      <ScrollArea
        {...tourAnchor(TOUR_ANCHORS.chatHistory)}
        className="min-h-0 flex-1 overflow-hidden"
      >
        <div className="w-full min-w-0 px-2.5 py-2">
          {pinned.length ? (
            <div className="mb-4 min-w-0">
              <p className="mb-2 px-2 text-[11px] font-semibold tracking-wider text-primary uppercase dark:text-info">
                Đã ghim
              </p>
              <div className="min-w-0 space-y-0.5">
                {pinned.map((conversation) => (
                  <ConversationRow
                    conversation={conversation}
                    isActive={conversation.id === activeConversationId}
                    key={conversation.id}
                    onDelete={onDeleteConversation}
                    onSelect={onSelectConversation}
                    onShare={isGuest ? undefined : onShareConversation}
                    onTogglePin={isGuest ? undefined : onTogglePinConversation}
                  />
                ))}
              </div>
            </div>
          ) : null}
          <div className="mb-2 flex items-center justify-between gap-2 px-2">
            <span className="text-[11px] font-semibold tracking-wider text-primary uppercase dark:text-info">
              Gần đây
            </span>
            {canDeleteAll ? (
              <button
                aria-label="Xóa tất cả đoạn chat"
                className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary dark:text-neutral-400"
                onClick={() => setIsDeleteAllOpen(true)}
                type="button"
              >
                <Trash2 aria-hidden="true" className="size-3" />
                Xóa tất cả
              </button>
            ) : null}
          </div>
          {conversations.length ? (
            <div className="min-w-0 space-y-0.5">
              {recent.map((conversation) => (
                <ConversationRow
                  conversation={conversation}
                  isActive={conversation.id === activeConversationId}
                  key={conversation.id}
                  onDelete={onDeleteConversation}
                  onSelect={onSelectConversation}
                  onShare={isGuest ? undefined : onShareConversation}
                  onTogglePin={isGuest ? undefined : onTogglePinConversation}
                />
              ))}
              {recent.length === 0 ? (
                <p className="px-2 py-1.5 text-xs text-muted-foreground">
                  Mọi đoạn chat đều đã được ghim.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="mx-2 rounded-xl border border-dashed py-6 text-center">
              <Search
                aria-hidden="true"
                className="mx-auto mb-1.5 size-4 text-muted-foreground"
              />
              <p className="text-xs font-medium text-muted-foreground">
                Chưa có đoạn chat nào
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Bottom User Account Menu (Exact same 10px container, 8px inner padding) */}
      <div className="shrink-0 border-t border-border/40 p-2.5">
        {isGuest ? (
          <div
            {...tourAnchor(TOUR_ANCHORS.chatGuestSignIn)}
            className="rounded-xl bg-background/60 p-3 dark:bg-muted/40"
          >
            <p className="text-sm font-semibold text-foreground">
              Đăng nhập để có trải nghiệm đầy đủ
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Đăng nhập để lưu lịch sử trò chuyện và xem nguồn tài liệu tham
              khảo chi tiết cho từng câu trả lời.
            </p>
            <Button
              className="mt-3 w-full cursor-pointer rounded-full"
              onClick={() => setIsLoginOpen(true)}
              size="sm"
            >
              Đăng nhập
            </Button>
          </div>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                {...tourAnchor(TOUR_ANCHORS.chatAccount)}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-background/80 focus-visible:outline-2 focus-visible:outline-primary dark:hover:bg-muted/50"
                type="button"
              >
                <UserAvatar
                  avatarUrl={session?.avatarUrl}
                  className="size-7 shrink-0"
                  fullName={session?.fullName}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground dark:text-neutral-100">
                    {session?.fullName ?? "Người dùng"}
                  </p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60" side="top">
              <DropdownMenuLabel className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {session?.fullName ?? "Người dùng"}
                </p>
                <p className="truncate text-xs font-normal text-muted-foreground">
                  {session?.email}
                </p>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem onSelect={() => navigate(ROUTES.home)}>
                <Home aria-hidden="true" />
                Trang chủ
              </DropdownMenuItem>
              {/* Only system-role accounts can open the admin workspace. */}
              {session?.isSystemRole ? (
                <DropdownMenuItem onSelect={() => navigate(ROUTES.admin)}>
                  <LayoutDashboard aria-hidden="true" />
                  Trang quản trị
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={() => navigate(ROUTES.tickets)}>
                <HelpCircle aria-hidden="true" />
                Yêu cầu hỗ trợ
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate(ROUTES.sharedLinks)}>
                <Link2 aria-hidden="true" />
                Liên kết đã chia sẻ
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem onSelect={() => navigate(ROUTES.profile)}>
                <UserRound aria-hidden="true" />
                Thông tin cá nhân
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setIsPasswordDialogOpen(true)}>
                <KeyRound aria-hidden="true" />
                Đổi mật khẩu
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                disabled={isLoggingOut}
                onSelect={() => void handleLogout()}
                variant="destructive"
              >
                <LogOut aria-hidden="true" />
                {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <ChangePasswordDialog
        onOpenChange={setIsPasswordDialogOpen}
        open={isPasswordDialogOpen}
      />

      {isDeleteAllOpen ? (
        <ConfirmDeleteDialog
          confirmLabel="Xóa tất cả"
          description={`Toàn bộ ${conversations.length} đoạn chat trong lịch sử sẽ bị xóa và mọi liên kết chia sẻ của chúng sẽ không mở được nữa.`}
          entityLabel="đoạn chat"
          isSubmitting={isDeletingAllConversations}
          onConfirm={confirmDeleteAll}
          onOpenChange={(open) => {
            if (!open) setIsDeleteAllOpen(false)
          }}
          title="Xóa tất cả đoạn chat?"
        />
      ) : null}
    </div>
  )
}

// How long a finger rests on a row before its menu opens (phones have no hover).
const LONG_PRESS_MS = 500

type ConversationRowProps = {
  conversation: Conversation
  // Shown when another title starts the same way (they'd truncate identically).
  isActive: boolean
  onDelete: (id: string) => void
  onSelect: (id: string) => void
  onShare?: (conversation: Conversation) => void
  onTogglePin?: (conversation: Conversation) => void
}

function ConversationRow({
  conversation,
  isActive,
  onDelete,
  onSelect,
  onShare,
  onTogglePin,
}: ConversationRowProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const pressTimer = useRef<number | null>(null)
  // A long press opened the menu: the click that follows the lifted finger must not navigate.
  const didLongPress = useRef(false)
  const isPinned = Boolean(conversation.pinnedAt)

  const cancelPress = () => {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current)
      pressTimer.current = null
    }
  }

  // A real link, so middle-click / Ctrl+click open the conversation in a new tab; a plain
  // click stays in the page (stops the stream, keeps the sidebar state).
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (didLongPress.current) {
      event.preventDefault()
      didLongPress.current = false
      return
    }
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    onSelect(conversation.id)
  }

  return (
    <div
      className={cn(
        "group flex w-full max-w-full min-w-0 items-center overflow-hidden rounded-xl transition-colors",
        isActive
          ? "bg-secondary font-medium text-secondary-foreground hover:bg-secondary/80"
          : "text-foreground/80 hover:bg-neutral-200/50 hover:text-foreground dark:text-neutral-300 dark:hover:bg-neutral-800/50 dark:hover:text-white"
      )}
    >
      <Link
        aria-current={isActive ? "page" : undefined}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 overflow-hidden px-2 py-2 text-left select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-primary"
        onClick={handleClick}
        onContextMenu={(event) => {
          // Long press on Android (and right-click): the row's own menu, not the browser's.
          event.preventDefault()
          setIsMenuOpen(true)
        }}
        onTouchEnd={cancelPress}
        onTouchMove={cancelPress}
        onTouchStart={() => {
          didLongPress.current = false
          cancelPress()
          pressTimer.current = window.setTimeout(() => {
            didLongPress.current = true
            setIsMenuOpen(true)
          }, LONG_PRESS_MS)
        }}
        title={conversation.title}
        to={chatConversationPath(conversation.id)}
      >
        <span className="block min-w-0 flex-1 truncate text-sm">
          {conversation.title}
        </span>
      </Link>

      <div className="flex shrink-0 items-center gap-0.5 pr-1.5">
        {isPinned ? (
          <Pin
            aria-label="Đã ghim"
            className="size-3.5 text-muted-foreground group-focus-within:hidden group-hover:hidden pointer-coarse:hidden"
            role="img"
          />
        ) : null}
        <DropdownMenu onOpenChange={setIsMenuOpen} open={isMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button
              aria-label={`Tùy chọn cho ${conversation.title}`}
              // Hover/focus reveal on desktop; always shown on touch screens, which have no hover.
              className="cursor-pointer rounded-md p-1 text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:text-foreground data-[state=open]:opacity-100 dark:text-neutral-400 dark:hover:text-white pointer-coarse:p-1.5 pointer-coarse:opacity-100"
              type="button"
            >
              <MoreHorizontal aria-hidden="true" className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            {onTogglePin ? (
              <DropdownMenuItem onSelect={() => onTogglePin(conversation)}>
                {isPinned ? (
                  <PinOff aria-hidden="true" />
                ) : (
                  <Pin aria-hidden="true" />
                )}
                {isPinned ? "Bỏ ghim" : "Ghim"}
              </DropdownMenuItem>
            ) : null}
            {onShare ? (
              <DropdownMenuItem onSelect={() => onShare(conversation)}>
                <Share2 aria-hidden="true" />
                Chia sẻ
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem
              onSelect={() => onDelete(conversation.id)}
              variant="destructive"
            >
              <Trash2 aria-hidden="true" />
              Xóa đoạn chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
