import type { ColumnDef } from "@tanstack/react-table"
import { Building, ChevronRight, FolderTree, Plus } from "lucide-react"
import { useCallback, useMemo, useState } from "react"

import { DataTable } from "@/components/shared/list/data-table"
import { EntityActionsMenu } from "@/components/shared/list/entity-actions-menu"
import { EntityStatusBadge } from "@/components/shared/list/entity-status-badge"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import type { Department } from "@/features/departments/schemas/department-schemas"
import { departmentLabel } from "@/features/departments/utils/department-label"
import {
  getDepthLevelStyle,
  visibleDepartmentRows,
  type FlattenedDepartmentNode,
} from "@/features/departments/utils/tree"
import { cn } from "@/lib/utils"
import { formatAuditDate } from "@/utils/date-format"

type DepartmentActionsProps = {
  canCreate: boolean
  canDelete: boolean
  canUpdate: boolean
  department: Department
  onAddChild: (parentId: string) => void
  onDetail: (department: Department) => void
  onEdit: (department: Department) => void
  onStatusRequest: (department: Department) => void
}

function TableDepartmentActions({
  canCreate,
  canDelete,
  canUpdate,
  department,
  onAddChild,
  onDetail,
  onEdit,
  onStatusRequest,
}: DepartmentActionsProps) {
  const isActive = department.isActive ?? true

  return (
    <EntityActionsMenu
      canDelete={canDelete}
      canUpdate={canUpdate}
      entityLabel={departmentLabel(department)}
      isActive={isActive}
      onDetail={() => onDetail(department)}
      onEdit={() => onEdit(department)}
      onStatusRequest={() => onStatusRequest(department)}
    >
      {canCreate ? (
        <DropdownMenuItem
          onClick={(event) => {
            event.stopPropagation()
            onAddChild(department.id)
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Thêm đơn vị trực thuộc</span>
        </DropdownMenuItem>
      ) : null}
    </EntityActionsMenu>
  )
}

type DepartmentTableViewProps = {
  canCreate: boolean
  canDelete: boolean
  canUpdate: boolean
  /** While a filter is applied every branch is open so all matches show. */
  expandAll?: boolean
  items: FlattenedDepartmentNode[]
  onAddChild: (parentId: string) => void
  onDetail: (department: Department) => void
  onEdit: (department: Department) => void
  onStatusRequest: (department: Department) => void
  onToggleAllSelection: (departmentIds: string[]) => void
  onToggleSelection: (departmentId: string) => void
  selectedIds: ReadonlySet<string>
}

export function DepartmentTableView({
  canCreate,
  canDelete,
  canUpdate,
  expandAll = false,
  items,
  onAddChild,
  onDetail,
  onEdit,
  onStatusRequest,
  onToggleAllSelection,
  onToggleSelection,
  selectedIds,
}: DepartmentTableViewProps) {
  // Collapsed by default: only top-level units show until a row is expanded.
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )

  const isExpanded = useCallback(
    (id: string) => expandAll || expandedIds.has(id),
    [expandAll, expandedIds]
  )

  const toggleExpanded = useCallback((id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const visibleItems = visibleDepartmentRows(items, isExpanded)
  const visibleIds = visibleItems.map((item) => item.id)
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id))

  const columns = useMemo<ColumnDef<FlattenedDepartmentNode, unknown>[]>(
    () => [
      {
        cell: ({ row }) => (
          <Checkbox
            aria-label={`Chọn ${departmentLabel(row.original)}`}
            checked={selectedIds.has(row.original.id)}
            onCheckedChange={() => onToggleSelection(row.original.id)}
            onClick={(event) => event.stopPropagation()}
          />
        ),
        header: () => (
          <Checkbox
            aria-label="Chọn tất cả phòng ban đang hiển thị"
            checked={allVisibleSelected}
            onCheckedChange={() => onToggleAllSelection(visibleIds)}
          />
        ),
        id: "select",
        meta: { className: "w-10", headerClassName: "w-10" },
      },
      {
        cell: ({ row }) => row.index + 1,
        header: "STT",
        id: "stt",
        meta: {
          className: "text-sm text-muted-foreground",
          headerClassName: "w-10",
        },
      },
      {
        cell: ({ row }) => {
          const depth = row.original.depth
          const isRoot = depth === 0
          const palette = getDepthLevelStyle(row.original.depth)

          const hasChildren = (row.original.children?.length ?? 0) > 0
          const expanded = isExpanded(row.original.id)

          return (
            <div
              className="flex items-center gap-2"
              style={{ paddingLeft: `${depth * 20}px` }}
            >
              {hasChildren ? (
                <button
                  aria-expanded={expanded}
                  aria-label={`${expanded ? "Thu gọn" : "Mở rộng"} ${departmentLabel(row.original)}`}
                  className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                  disabled={expandAll}
                  onClick={(event) => {
                    event.stopPropagation()
                    toggleExpanded(row.original.id)
                  }}
                  type="button"
                >
                  <ChevronRight
                    aria-hidden="true"
                    className={cn(
                      "size-4 transition-transform",
                      expanded && "rotate-90"
                    )}
                  />
                </button>
              ) : (
                <span aria-hidden="true" className="size-6 shrink-0" />
              )}

              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-md",
                  palette.icon
                )}
              >
                <Building className="size-3.5" aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <span
                  className={cn(
                    "block truncate font-medium",
                    isRoot
                      ? "font-semibold text-foreground"
                      : "text-foreground/90"
                  )}
                >
                  {departmentLabel(row.original)}
                </span>
                {/* The readable name is the description; the code stays as the second line. */}
                {row.original.description?.trim() ? (
                  <span className="block truncate font-mono text-xs text-muted-foreground">
                    {row.original.name}
                  </span>
                ) : null}
              </div>
            </div>
          )
        },
        header: "Tên phòng ban",
        id: "name",
        meta: { className: "min-w-56 whitespace-normal" },
      },
      {
        cell: ({ row }) => {
          const palette = getDepthLevelStyle(row.original.depth)
          return (
            <Badge
              variant="outline"
              className={cn(palette.border, palette.icon)}
            >
              {palette.label}
            </Badge>
          )
        },
        header: "Loại đơn vị",
        id: "category",
        meta: {
          className: "text-center w-36",
          headerClassName: "text-center w-36",
        },
      },
      {
        cell: ({ row }) =>
          row.original.parentName ? (
            <span className="text-xs font-medium text-muted-foreground">
              {row.original.parentName}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground/50">—</span>
          ),
        header: "Trực thuộc",
        id: "parentName",
        // The tree's indentation already shows the parent; dropped below
        // 1536px so status stays clear of the pinned actions column.
        meta: {
          className: "hidden 2xl:table-cell",
          headerClassName: "hidden 2xl:table-cell",
        },
      },
      {
        cell: ({ row }) => {
          const count = row.original.children?.length ?? 0
          if (!count)
            return <span className="text-xs text-muted-foreground/50">0</span>
          return (
            <Badge variant="outline" className="gap-1 text-xs">
              <FolderTree className="size-3" aria-hidden="true" />
              <span>{count} đơn vị</span>
            </Badge>
          )
        },
        header: "Đơn vị trực thuộc",
        id: "childrenCount",
        meta: {
          className: "text-center w-36",
          headerClassName: "text-center w-36",
        },
      },
      {
        cell: ({ row }) => (
          <EntityStatusBadge isActive={row.original.isActive ?? true} />
        ),
        header: "Trạng thái",
        id: "status",
        meta: {
          className: "text-center w-32",
          headerClassName: "text-center w-32",
        },
      },
      {
        cell: ({ row }) => formatAuditDate(row.original.createdAt),
        header: "Ngày tạo",
        id: "createdAt",
        meta: { className: "text-sm text-muted-foreground w-32" },
      },
      {
        cell: ({ row }) => (
          <TableDepartmentActions
            canCreate={canCreate}
            canDelete={canDelete}
            canUpdate={canUpdate}
            department={row.original as Department}
            onAddChild={onAddChild}
            onDetail={onDetail}
            onEdit={onEdit}
            onStatusRequest={onStatusRequest}
          />
        ),
        header: "Hành động",
        id: "actions",
        meta: { className: "text-right", headerClassName: "text-right" },
      },
    ],
    [
      allVisibleSelected,
      canCreate,
      canDelete,
      canUpdate,
      expandAll,
      isExpanded,
      onAddChild,
      onDetail,
      onEdit,
      onStatusRequest,
      onToggleAllSelection,
      onToggleSelection,
      selectedIds,
      toggleExpanded,
      visibleIds,
    ]
  )

  return (
    <DataTable
      columns={columns}
      data={visibleItems}
      getRowId={(dept) => dept.id}
    />
  )
}
