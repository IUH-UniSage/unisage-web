import type { ColumnDef } from "@tanstack/react-table"
import { Trash2 } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

import { ConfirmDeleteDialog } from "@/components/shared/dialog/confirm-delete-dialog"
import { DataTable } from "@/components/shared/list/data-table"
import { EntityActionsMenu } from "@/components/shared/list/entity-actions-menu"
import { ListToolbar } from "@/components/shared/list/list-toolbar"
import { Pagination } from "@/components/shared/list/pagination"
import { SearchEmpty } from "@/components/shared/list/search-empty"
import { Badge } from "@/components/ui/badge"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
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
import { useAuth } from "@/features/auth/hooks/use-auth"
import { PERMISSION_POLICIES } from "@/features/auth/utils/permission-policies"
import {
  useAdminConversationsQuery,
  useDeleteAdminConversationMutation,
} from "@/features/conversations/queries/admin"
import type { AdminConversation } from "@/features/conversations/schemas/admin-conversation-schemas"
import { formatDateTime } from "@/utils/date"
import { getErrorMessage } from "@/utils/error-handler"
import { hasAnyPermissionInfo } from "@/utils/permissions"

const PAGE_SIZE = 20
const ALL = "ALL"

type Filters = {
  owner: "ALL" | "GUEST" | "USER"
  search: string
  status: "ACTIVE" | "ALL" | "DELETED"
}

const DEFAULT_FILTERS: Filters = { owner: ALL, search: "", status: "ACTIVE" }

function OwnerCell({ conversation }: { conversation: AdminConversation }) {
  if (conversation.guest) {
    return <span className="text-sm text-muted-foreground">Khách</span>
  }
  return (
    <div className="min-w-0 text-sm">
      <p className="truncate font-medium">
        {conversation.ownerName || conversation.ownerEmail}
      </p>
      <p className="truncate text-xs text-muted-foreground">
        {conversation.ownerCode}
      </p>
    </div>
  )
}

function StatusBadge({ conversation }: { conversation: AdminConversation }) {
  return conversation.deletedAt ? (
    <Badge variant="destructive">Đã xoá</Badge>
  ) : (
    <Badge variant="secondary">Đang dùng</Badge>
  )
}

/** Everyone's conversations: search, filter, open, delete. */
export function AdminConversationList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const canDelete = hasAnyPermissionInfo(
    session?.permissions ?? [],
    PERMISSION_POLICIES.adminConversationsDelete
  )
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState<Filters>(DEFAULT_FILTERS)
  const [applied, setApplied] = useState<Filters>(DEFAULT_FILTERS)
  const [deleting, setDeleting] = useState<AdminConversation | null>(null)
  const deleteConversation = useDeleteAdminConversationMutation()

  const { data, error, isPending } = useAdminConversationsQuery({
    deleted: applied.status === ALL ? undefined : applied.status === "DELETED",
    guest: applied.owner === ALL ? undefined : applied.owner === "GUEST",
    limit: PAGE_SIZE,
    page,
    search: applied.search.trim() || undefined,
  })
  const conversations = useMemo(() => data?.data ?? [], [data])
  const isFiltered =
    applied.search !== "" ||
    applied.owner !== DEFAULT_FILTERS.owner ||
    applied.status !== DEFAULT_FILTERS.status

  const renderActions = (conversation: AdminConversation) => (
    <EntityActionsMenu
      entityLabel="hội thoại"
      onDetail={() =>
        void navigate(adminConversationDetailPath(conversation.id))
      }
    >
      {canDelete && !conversation.deletedAt ? (
        <DropdownMenuItem
          onClick={() => setDeleting(conversation)}
          variant="destructive"
        >
          <Trash2 aria-hidden="true" className="size-4" />
          <span>Xoá</span>
        </DropdownMenuItem>
      ) : null}
    </EntityActionsMenu>
  )

  const columns: ColumnDef<AdminConversation, unknown>[] = [
    {
      cell: ({ row }) => (
        <p className="line-clamp-2 text-sm font-medium wrap-break-word">
          {row.original.title || "Không có tiêu đề"}
        </p>
      ),
      header: "Tiêu đề",
      id: "title",
    },
    {
      cell: ({ row }) => <OwnerCell conversation={row.original} />,
      header: "Người dùng",
      id: "owner",
      meta: { headerClassName: "w-56" },
    },
    {
      cell: ({ row }) => row.original.messageCount,
      header: "Tin nhắn",
      id: "messageCount",
      meta: { className: "text-sm", headerClassName: "w-24" },
    },
    {
      cell: ({ row }) => formatDateTime(row.original.updatedAt),
      header: "Cập nhật",
      id: "updatedAt",
      meta: { className: "text-sm whitespace-nowrap", headerClassName: "w-36" },
    },
    {
      cell: ({ row }) => <StatusBadge conversation={row.original} />,
      header: "Trạng thái",
      id: "status",
      meta: { headerClassName: "w-28" },
    },
    {
      cell: ({ row }) => renderActions(row.original),
      header: "Hành động",
      id: "actions",
      meta: { className: "text-right", headerClassName: "text-right" },
    },
  ]

  const applyFilters = () => {
    setApplied(draft)
    setPage(1)
  }

  const resetFilters = () => {
    setDraft(DEFAULT_FILTERS)
    setApplied(DEFAULT_FILTERS)
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <ListToolbar
          autoApplyKey={`${draft.owner}|${draft.status}`}
          isFiltered={isFiltered}
          onApplyFilters={applyFilters}
          onResetFilters={resetFilters}
          onSearchChange={(search) =>
            setDraft((current) => ({ ...current, search }))
          }
          search={draft.search}
          searchAriaLabel="Tìm hội thoại"
          searchPlaceholder="Tìm theo tiêu đề, tên, mã hoặc email..."
        >
          <Select
            onValueChange={(owner) =>
              setDraft((current) => ({
                ...current,
                owner: owner as Filters["owner"],
              }))
            }
            value={draft.owner}
          >
            <SelectTrigger
              aria-label="Lọc theo người dùng"
              className="w-full sm:w-44"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mọi người dùng</SelectItem>
              <SelectItem value="USER">Có tài khoản</SelectItem>
              <SelectItem value="GUEST">Khách</SelectItem>
            </SelectContent>
          </Select>
          <Select
            onValueChange={(status) =>
              setDraft((current) => ({
                ...current,
                status: status as Filters["status"],
              }))
            }
            value={draft.status}
          >
            <SelectTrigger
              aria-label="Lọc theo trạng thái"
              className="w-full sm:w-40"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mọi trạng thái</SelectItem>
              <SelectItem value="ACTIVE">Đang dùng</SelectItem>
              <SelectItem value="DELETED">Đã xoá</SelectItem>
            </SelectContent>
          </Select>
        </ListToolbar>

        {isPending ? (
          <div aria-label="Đang tải hội thoại" className="space-y-2 p-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : error ? (
          <p className="m-4 rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2.5 text-sm text-destructive">
            {getErrorMessage(error)}
          </p>
        ) : conversations.length === 0 ? (
          <SearchEmpty
            description={
              isFiltered
                ? "Thử đổi hoặc đặt lại bộ lọc."
                : "Chưa có hội thoại nào."
            }
            title="Không tìm thấy hội thoại phù hợp"
          />
        ) : (
          <>
            <div className="hidden md:block">
              <DataTable
                columns={columns}
                data={conversations}
                getRowId={(conversation) => conversation.id}
              />
            </div>
            <div
              {...tourAnchor(TOUR_ANCHORS.mobileList)}
              className="grid grid-cols-1 gap-3 p-3 md:hidden"
            >
              {conversations.map((conversation) => (
                <article
                  className="rounded-xl border p-4"
                  key={conversation.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 text-sm font-medium wrap-break-word">
                      {conversation.title || "Không có tiêu đề"}
                    </p>
                    <StatusBadge conversation={conversation} />
                  </div>
                  <div className="mt-2">
                    <OwnerCell conversation={conversation} />
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t pt-3">
                    <p className="text-xs text-muted-foreground">
                      {conversation.messageCount} tin nhắn ·{" "}
                      {formatDateTime(conversation.updatedAt)}
                    </p>
                    {renderActions(conversation)}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {data ? (
        <Pagination
          currentPage={page}
          onPageChange={setPage}
          pageSize={PAGE_SIZE}
          totalItems={data.totalItems}
          totalPages={data.totalPages}
        />
      ) : null}

      {deleting ? (
        <ConfirmDeleteDialog
          description={`"${deleting.title || "Không có tiêu đề"}" sẽ biến mất khỏi danh sách của người dùng và các liên kết chia sẻ của nó bị thu hồi.`}
          entityLabel="hội thoại"
          isSubmitting={deleteConversation.isPending}
          onConfirm={async () => {
            await deleteConversation.mutateAsync(deleting.id)
            setDeleting(null)
          }}
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
          title="Xoá hội thoại?"
        />
      ) : null}
    </div>
  )
}
