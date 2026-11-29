import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Search,
  SlidersHorizontal,
} from "lucide-react"
import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SearchableSelect } from "@/components/shared/searchable-select"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { adminConversationDetailPath } from "@/constants/paths"
import { useAccessLevelsQuery } from "@/features/access-level/queries/use-queries"
import { MessageSearchDialog } from "@/features/conversations/components/message-search-dialog"
import { useAdminConversationsQuery } from "@/features/conversations/queries/admin"
import type { AdminConversation } from "@/features/conversations/schemas/admin-conversation-schemas"
import { describeDevice } from "@/features/conversations/utils/describe-device"
import { listQuery } from "@/features/conversations/utils/admin-search-params"
import { useDepartmentsQuery } from "@/features/departments/queries/use-queries"
import { departmentLabel } from "@/features/departments/utils/department-label"
import { flattenDepartmentTreeWithDepth } from "@/features/departments/utils/tree"
import { useAccessRolesQuery } from "@/features/rbac/queries/use-queries"
import { useDebounce } from "@/hooks/use-debounce"
import { cn } from "@/lib/utils"
import { appDayBoundaryToUtc, formatDateTime } from "@/utils/date"
import { getErrorMessage } from "@/utils/error-handler"

const PAGE_SIZE = 30
const ALL = "all"

/** Who may read what, in one line; the full list is in the tooltip. */
function grantSummary(conversation: AdminConversation) {
  if (conversation.guest) return null
  if (conversation.ownerRole === "SUPER_ADMIN") return "Mọi phòng ban"
  const [first, ...rest] = conversation.ownerDepartments
  if (!first) return "Không có quyền phòng ban"
  const more = rest.length ? ` +${rest.length}` : ""
  return `${first.departmentName} · cấp ${first.accessLevel}${more}`
}

function ConversationRow({
  conversation,
}: {
  conversation: AdminConversation
}) {
  const who = conversation.guest
    ? "Khách"
    : conversation.ownerName || conversation.ownerEmail
  const origin = [conversation.clientIp, describeDevice(conversation.userAgent)]
    .filter(Boolean)
    .join(" · ")
  const grants = conversation.ownerDepartments
    .map((g) => `${g.departmentName} · cấp ${g.accessLevel}`)
    .join("\n")

  return (
    <>
      <p className="flex items-baseline gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {conversation.title || "Không có tiêu đề"}
        </span>
        <span className="shrink-0 text-[11px] text-muted-foreground">
          {formatDateTime(conversation.updatedAt)}
        </span>
      </p>
      <p
        className="mt-0.5 truncate text-xs text-muted-foreground"
        title={grants}
      >
        {[who, grantSummary(conversation)].filter(Boolean).join(" — ")}
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <span
          className="min-w-0 flex-1 truncate"
          title={conversation.userAgent ?? undefined}
        >
          {origin}
        </span>
        {conversation.errorCount ? (
          <Badge variant="destructive">{conversation.errorCount} lỗi</Badge>
        ) : null}
        {conversation.ticketCount ? (
          <Badge variant="destructive">{conversation.ticketCount} góp ý</Badge>
        ) : null}
        {conversation.deletedAt ? (
          <Badge variant="outline">Đã xoá</Badge>
        ) : null}
      </p>
    </>
  )
}

/**
 * The conversation list, styled like the chat history. Its filters live in the
 * URL, so they survive opening a conversation and a reload.
 */
export function AdminConversationSidebar({
  className,
  selectedId,
}: {
  className?: string
  selectedId?: string
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get("q") ?? ""
  const owner = searchParams.get("owner") ?? ALL
  const status = searchParams.get("status") ?? "active"
  const page = Number(searchParams.get("page")) || 1
  const onlyErrors = searchParams.get("errors") === "1"
  const onlyTickets = searchParams.get("tickets") === "1"
  const from = searchParams.get("from") ?? ""
  const to = searchParams.get("to") ?? ""
  const departmentId = searchParams.get("department") ?? ""
  const level = searchParams.get("level") ?? ALL
  const role = searchParams.get("role") ?? ALL
  const departments = useDepartmentsQuery()
  const accessLevels = useAccessLevelsQuery()
  const roles = useAccessRolesQuery()
  const departmentOptions = [
    { id: ALL, label: "Mọi phòng ban" },
    ...flattenDepartmentTreeWithDepth(departments.data ?? []).map((node) => ({
      id: node.id,
      label: `${"— ".repeat(node.depth)}${departmentLabel(node)}`,
    })),
  ]
  const debouncedSearch = useDebounce(search.trim(), 300)
  const advancedCount = [
    status !== "active",
    from,
    to,
    departmentId,
    level !== ALL,
    role !== ALL,
  ].filter(Boolean).length
  const [showFilters, setShowFilters] = useState(advancedCount > 0)
  const [searchingMessages, setSearchingMessages] = useState(false)

  const { data, error, isPending } = useAdminConversationsQuery({
    accessLevel: level === ALL ? undefined : Number(level),
    departmentId: departmentId || undefined,
    role: role === ALL ? undefined : role,
    deleted: status === ALL ? undefined : status === "deleted",
    fromDate: from ? appDayBoundaryToUtc(from, "start") : undefined,
    guest: owner === ALL ? undefined : owner === "guest",
    hasError: onlyErrors || undefined,
    hasTicket: onlyTickets || undefined,
    limit: PAGE_SIZE,
    page,
    search: debouncedSearch || undefined,
    toDate: to ? appDayBoundaryToUtc(to, "end") : undefined,
  })

  // A new filter starts again from the first page.
  const setParam = (key: string, value: string, fallback: string) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (key !== "page") next.delete("page")
        if (value === fallback) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true }
    )
  }

  const query = listQuery(searchParams)
  const quickFilters = [
    {
      active: owner === ALL && !onlyErrors && !onlyTickets,
      label: "Tất cả",
      pick: { errors: "", owner: "", tickets: "" },
    },
    {
      active: owner === "guest",
      label: "Khách",
      pick: { owner: owner === "guest" ? "" : "guest" },
    },
    {
      active: owner === "user",
      label: "Đã đăng nhập",
      pick: { owner: owner === "user" ? "" : "user" },
    },
    {
      active: onlyErrors,
      label: "Có lỗi",
      pick: { errors: onlyErrors ? "" : "1" },
    },
    {
      active: onlyTickets,
      label: "Có góp ý",
      pick: { tickets: onlyTickets ? "" : "1" },
    },
  ]
  const pickQuick = (values: Record<string, string | undefined>) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete("page")
        for (const [key, value] of Object.entries(values)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        return next
      },
      { replace: true }
    )
  }

  return (
    <aside
      aria-label="Danh sách hội thoại"
      className={cn("flex min-h-0 flex-col border-r bg-card", className)}
    >
      <div
        {...tourAnchor(TOUR_ANCHORS.pageHeader)}
        className="max-h-[60%] shrink-0 space-y-2 overflow-y-auto border-b p-3"
      >
        <h1 className="text-sm font-bold">
          Hội thoại
          {data ? (
            <span className="ml-1.5 font-normal text-muted-foreground">
              {data.totalItems}
            </span>
          ) : null}
        </h1>
        <div className="flex gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label="Tìm hội thoại"
              className="pl-8"
              onChange={(event) => setParam("q", event.target.value, "")}
              placeholder="Tiêu đề, người, nội dung, ID, IP..."
              value={search}
            />
          </div>
          <Button
            aria-label="Tìm tin nhắn"
            onClick={() => setSearchingMessages(true)}
            size="icon"
            title="Tìm tin nhắn"
            variant="outline"
          >
            <MessageSquareText aria-hidden="true" />
          </Button>
          <Button
            aria-expanded={showFilters}
            aria-label="Bộ lọc"
            className="relative"
            onClick={() => setShowFilters(!showFilters)}
            size="icon"
            title="Bộ lọc"
            variant={showFilters ? "default" : "outline"}
          >
            <SlidersHorizontal aria-hidden="true" />
            {advancedCount ? (
              <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-knowledge text-[10px] font-bold text-foreground">
                {advancedCount}
              </span>
            ) : null}
          </Button>
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {quickFilters.map((item) => (
            <button
              aria-pressed={item.active}
              className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              key={item.label}
              onClick={() => pickQuick(item.pick)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className={cn("grid grid-cols-2 gap-2", !showFilters && "hidden")}>
          <Select
            onValueChange={(value) => setParam("status", value, "active")}
            value={status}
          >
            <SelectTrigger aria-label="Lọc theo trạng thái" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Tất cả</SelectItem>
              <SelectItem value="active">Đang dùng</SelectItem>
              <SelectItem value="deleted">Đã xoá</SelectItem>
            </SelectContent>
          </Select>
          <div className="col-span-2">
            <SearchableSelect
              ariaLabel="Lọc theo phòng ban của người hỏi"
              onValueChange={(value) => setParam("department", value, ALL)}
              options={departmentOptions}
              searchPlaceholder="Tìm phòng ban..."
              value={departmentId || ALL}
            />
          </div>
          <Select
            onValueChange={(value) => setParam("level", value, ALL)}
            value={level}
          >
            <SelectTrigger
              aria-label="Lọc theo cấp độ truy cập"
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mọi cấp độ</SelectItem>
              {(accessLevels.data ?? []).map((item) => (
                <SelectItem key={item.id} value={String(item.level)}>
                  Cấp {item.level}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            onValueChange={(value) => setParam("role", value, ALL)}
            value={role}
          >
            <SelectTrigger aria-label="Lọc theo vai trò" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mọi vai trò</SelectItem>
              {(roles.data?.data ?? []).map((item) => (
                <SelectItem key={item.id} value={item.name}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <label className="text-xs text-muted-foreground">
            Từ ngày
            <Input
              max={to || undefined}
              onChange={(event) => setParam("from", event.target.value, "")}
              type="date"
              value={from}
            />
          </label>
          <label className="text-xs text-muted-foreground">
            Đến ngày
            <Input
              min={from || undefined}
              onChange={(event) => setParam("to", event.target.value, "")}
              type="date"
              value={to}
            />
          </label>
          {advancedCount ? (
            <Button
              className="col-span-2"
              onClick={() => setSearchParams({}, { replace: true })}
              size="sm"
              variant="ghost"
            >
              Xoá bộ lọc
            </Button>
          ) : null}
        </div>
      </div>
      {searchingMessages ? (
        <MessageSearchDialog
          conversationId={selectedId}
          onOpenChange={setSearchingMessages}
        />
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {isPending ? (
          <div aria-label="Đang tải hội thoại" className="space-y-2">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : error ? (
          <p className="p-2 text-sm text-destructive">
            {getErrorMessage(error)}
          </p>
        ) : data.data.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            Không có hội thoại phù hợp.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {data.data.map((conversation) => (
              <li key={conversation.id}>
                <Link
                  aria-current={
                    conversation.id === selectedId ? "page" : undefined
                  }
                  className="block rounded-lg border-l-4 border-transparent px-2.5 py-2 hover:bg-muted aria-[current=page]:border-primary aria-[current=page]:bg-secondary"
                  to={`${adminConversationDetailPath(conversation.id)}${query}`}
                >
                  <ConversationRow conversation={conversation} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {data && data.totalPages > 1 ? (
        <div className="flex items-center justify-between border-t p-2 text-xs text-muted-foreground">
          <Button
            aria-label="Trang trước"
            disabled={page <= 1}
            onClick={() => setParam("page", String(page - 1), "1")}
            size="icon-sm"
            variant="ghost"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          Trang {page}/{data.totalPages}
          <Button
            aria-label="Trang sau"
            disabled={page >= data.totalPages}
            onClick={() => setParam("page", String(page + 1), "1")}
            size="icon-sm"
            variant="ghost"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </aside>
  )
}
