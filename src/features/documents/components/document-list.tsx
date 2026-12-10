import type { ColumnDef } from "@tanstack/react-table"
import {
  Download,
  Eye,
  Layers,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
  UploadCloud,
} from "lucide-react"
import { useCallback, useMemo } from "react"

import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/shared/list/data-table"
import { ListToolbar } from "@/components/shared/list/list-toolbar"
import { Pagination } from "@/components/shared/list/pagination"
import { SearchEmpty } from "@/components/shared/list/search-empty"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { useCategoriesQuery } from "@/features/categories/queries/use-queries"
import { useDepartmentsQuery } from "@/features/departments/queries/use-queries"
import { departmentLabel } from "@/features/departments/utils/department-label"
import { flattenDepartmentTreeWithDepth } from "@/features/departments/utils/tree"
import {
  ALL_FILTER,
  DOCUMENT_PAGE_SIZE,
  type DocumentFilterValues,
} from "@/features/documents/hooks/use-document-dashboard"
import { useDepartmentLabels } from "@/features/departments/hooks/use-department-labels"
import type { Document } from "@/features/documents/schemas/document-schemas"
import { cn } from "@/lib/utils"
import {
  DOC_STATUS_LABELS,
  getDocStatusBadgeClassName,
  getDocStatusLabel,
} from "@/constants/doc-status"
import { formatAuditDate } from "@/utils/date-format"

type DocumentActionsProps = {
  canDelete: boolean
  canProcess: boolean
  canUpdate: boolean
  document: Document
  onEdit: (document: Document) => void
  onProcess: (document: Document) => void
  onReprocess: (document: Document) => void
  onRequestDelete: (document: Document) => void
  onViewChunks: (document: Document) => void
  onViewDetail: (document: Document) => void
}

function DocumentActions({
  canDelete,
  canProcess,
  canUpdate,
  document,
  onEdit,
  onProcess,
  onReprocess,
  onRequestDelete,
  onViewChunks,
  onViewDetail,
}: DocumentActionsProps) {
  const canDownload = Boolean(document.fileUrl)
  const canProcessThisDocument = canProcess && document.status !== "COMPLETED"
  // An ingested document found to be chunked wrong is chunked and embedded
  // again from scratch; its old points go once the new ones are in.
  const canReprocessThisDocument = canProcess && document.status === "COMPLETED"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={`Hành động cho tài liệu ${document.title}`}
          size="icon-sm"
          variant="ghost"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      {/* The base content is as wide as its trigger; this one is an icon button, so text wrapped. */}
      <DropdownMenuContent
        align="end"
        className="w-auto min-w-64 [&_[role=menuitem]]:whitespace-nowrap"
      >
        <DropdownMenuItem onSelect={() => onViewDetail(document)}>
          <Eye aria-hidden="true" />
          Xem chi tiết
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onViewChunks(document)}>
          <Layers aria-hidden="true" />
          Quản lý chunk
        </DropdownMenuItem>
        {canDownload ? (
          <DropdownMenuItem asChild>
            <a
              href={document.fileUrl ?? undefined}
              rel="noopener noreferrer"
              target="_blank"
            >
              <Download aria-hidden="true" />
              Tải xuống
            </a>
          </DropdownMenuItem>
        ) : null}
        {canProcessThisDocument ? (
          <DropdownMenuItem onSelect={() => onProcess(document)}>
            <UploadCloud aria-hidden="true" />
            Xử lý nạp liệu
          </DropdownMenuItem>
        ) : null}
        {canReprocessThisDocument ? (
          <DropdownMenuItem onSelect={() => onReprocess(document)}>
            <RotateCcw aria-hidden="true" />
            Chunk & embed lại
          </DropdownMenuItem>
        ) : null}
        {canUpdate ? (
          <DropdownMenuItem onSelect={() => onEdit(document)}>
            <Pencil aria-hidden="true" />
            Chỉnh sửa
          </DropdownMenuItem>
        ) : null}
        {canDelete ? (
          <DropdownMenuItem
            onSelect={() => onRequestDelete(document)}
            variant="destructive"
          >
            <Trash2 aria-hidden="true" />
            Xóa
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type DocumentListProps = {
  canDelete: boolean
  canProcess: boolean
  canUpdate: boolean
  currentPage: number
  documents: Document[]
  filters: DocumentFilterValues
  isFiltered: boolean
  onApplyFilters: () => void
  onEdit: (document: Document) => void
  onFilterChange: (key: keyof DocumentFilterValues, value: string) => void
  onPageChange: (page: number) => void
  onResetFilters: () => void
  onProcess: (document: Document) => void
  onReprocess: (document: Document) => void
  onRequestDelete: (document: Document) => void
  onViewChunks: (document: Document) => void
  onViewDetail: (document: Document) => void
  /** Live embed-progress percent per document id - see DocumentDashboard. */
  progressByDocumentId?: Record<string, number>
  totalItems: number
  totalPages: number
}

function StatusBadge({
  document,
  progressByDocumentId,
}: {
  document: Document
  progressByDocumentId: Record<string, number> | undefined
}) {
  const percent = progressByDocumentId?.[document.id]
  const isProcessing =
    (document.status === "PENDING" || document.status === "PROCESSING") &&
    percent != null

  return (
    <Badge
      className={cn(
        "gap-1.5 px-2.5",
        isProcessing
          ? getDocStatusBadgeClassName("PROCESSING")
          : getDocStatusBadgeClassName(document.status)
      )}
      variant="ghost"
    >
      {isProcessing
        ? `Đang xử lý - ${Math.round(percent)}%`
        : getDocStatusLabel(document.status)}
    </Badge>
  )
}

type DocumentFiltersProps = {
  filters: DocumentFilterValues
  isFiltered: boolean
  onApplyFilters: () => void
  onFilterChange: (key: keyof DocumentFilterValues, value: string) => void
  onResetFilters: () => void
}

function DocumentFilters({
  filters,
  isFiltered,
  onApplyFilters,
  onFilterChange,
  onResetFilters,
}: DocumentFiltersProps) {
  const categoriesQuery = useCategoriesQuery()
  const departmentsQuery = useDepartmentsQuery()
  const flatDepartments = flattenDepartmentTreeWithDepth(
    departmentsQuery.data ?? []
  )

  return (
    <ListToolbar
      autoApplyKey={[filters.status, filters.category, filters.department].join(
        "|"
      )}
      isFiltered={isFiltered}
      onApplyFilters={onApplyFilters}
      onResetFilters={onResetFilters}
      onSearchChange={(value) => onFilterChange("search", value)}
      search={filters.search}
      searchAriaLabel="Tìm tài liệu"
      searchPlaceholder="Tìm theo tiêu đề hoặc tên file..."
    >
      <Select
        onValueChange={(value) => onFilterChange("status", value)}
        value={filters.status}
      >
        <SelectTrigger
          aria-label="Lọc trạng thái tài liệu"
          className="w-full sm:w-40"
        >
          <SelectValue placeholder="Tất cả trạng thái" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_FILTER}>Tất cả trạng thái</SelectItem>
          {Object.entries(DOC_STATUS_LABELS).map(([status, label]) => (
            <SelectItem key={status} value={status}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        onValueChange={(value) => onFilterChange("category", value)}
        value={filters.category}
      >
        <SelectTrigger
          aria-label="Lọc danh mục tài liệu"
          className="w-full sm:w-44"
        >
          <SelectValue placeholder="Tất cả danh mục" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_FILTER}>Tất cả danh mục</SelectItem>
          {(categoriesQuery.data ?? []).map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        onValueChange={(value) => onFilterChange("department", value)}
        value={filters.department}
      >
        <SelectTrigger
          aria-label="Lọc phòng ban của tài liệu"
          className="w-full sm:w-48"
        >
          <SelectValue placeholder="Tất cả phòng ban" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_FILTER}>Tất cả phòng ban</SelectItem>
          {flatDepartments.map((department) => (
            <SelectItem key={department.id} value={department.id}>
              {"— ".repeat(department.depth)}
              {departmentLabel(department)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </ListToolbar>
  )
}

export function DocumentList({
  canDelete,
  canProcess,
  canUpdate,
  currentPage,
  documents,
  filters,
  isFiltered,
  onApplyFilters,
  onEdit,
  onFilterChange,
  onPageChange,
  onResetFilters,
  onProcess,
  onReprocess,
  onRequestDelete,
  onViewChunks,
  onViewDetail,
  progressByDocumentId,
  totalItems,
  totalPages,
}: DocumentListProps) {
  const firstRowNumber = (currentPage - 1) * DOCUMENT_PAGE_SIZE + 1
  const labelOfDepartment = useDepartmentLabels()
  const departmentOf = useCallback(
    (document: Document) =>
      document.departmentName
        ? labelOfDepartment(document.departmentId, document.departmentName)
        : "—",
    [labelOfDepartment]
  )

  const columns = useMemo<ColumnDef<Document, unknown>[]>(
    () => [
      {
        cell: ({ row }) => firstRowNumber + row.index,
        header: "STT",
        id: "stt",
        meta: {
          className: "text-sm text-muted-foreground",
          headerClassName: "w-10",
        },
      },
      {
        cell: ({ row }) => (
          <p className="font-semibold">{row.original.title}</p>
        ),
        header: "Tiêu đề",
        id: "title",
        meta: { className: "min-w-56 whitespace-normal" },
      },
      {
        cell: ({ row }) => row.original.fileType?.toUpperCase() || "—",
        header: "Loại tệp",
        id: "fileType",
        meta: { className: "text-sm" },
      },
      {
        cell: ({ row }) => row.original.categoryName || "—",
        header: "Danh mục tài liệu",
        id: "category",
        meta: { className: "text-sm" },
      },
      {
        cell: ({ row }) => departmentOf(row.original),
        header: "Phòng ban",
        id: "department",
        meta: { className: "text-sm" },
      },
      {
        cell: ({ row }) => formatAuditDate(row.original.createdAt),
        header: "Ngày tạo",
        id: "createdAt",
        meta: { className: "text-sm" },
      },
      {
        cell: ({ row }) => (
          <StatusBadge
            document={row.original}
            progressByDocumentId={progressByDocumentId}
          />
        ),
        header: "Trạng thái",
        id: "status",
      },
      {
        cell: ({ row }) => (
          <DocumentActions
            canDelete={canDelete}
            canProcess={canProcess}
            canUpdate={canUpdate}
            document={row.original}
            onEdit={onEdit}
            onProcess={onProcess}
            onReprocess={onReprocess}
            onRequestDelete={onRequestDelete}
            onViewChunks={onViewChunks}
            onViewDetail={onViewDetail}
          />
        ),
        header: "Hành động",
        id: "actions",
        meta: { className: "text-right", headerClassName: "text-right" },
      },
    ],
    [
      canDelete,
      canProcess,
      canUpdate,
      departmentOf,
      firstRowNumber,
      onEdit,
      onProcess,
      onReprocess,
      onRequestDelete,
      onViewChunks,
      onViewDetail,
      progressByDocumentId,
    ]
  )

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <DocumentFilters
        filters={filters}
        isFiltered={isFiltered}
        onApplyFilters={onApplyFilters}
        onFilterChange={onFilterChange}
        onResetFilters={onResetFilters}
      />

      {documents.length ? (
        <div className="hidden md:block">
          <DataTable
            columns={columns}
            data={documents}
            getRowId={(document) => document.id}
          />
        </div>
      ) : null}

      {documents.length ? (
        <div
          {...tourAnchor(TOUR_ANCHORS.mobileList)}
          className="grid grid-cols-1 gap-3 p-3 md:hidden"
        >
          {documents.map((document, index) => (
            <article className="rounded-xl border p-4" key={document.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">
                    #{firstRowNumber + index}
                  </p>
                  <p className="font-semibold">{document.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {document.fileType?.toUpperCase() || "—"} ·{" "}
                    {document.categoryName || "—"} · {departmentOf(document)}
                  </p>
                </div>
                <DocumentActions
                  canDelete={canDelete}
                  canProcess={canProcess}
                  canUpdate={canUpdate}
                  document={document}
                  onEdit={onEdit}
                  onProcess={onProcess}
                  onReprocess={onReprocess}
                  onRequestDelete={onRequestDelete}
                  onViewChunks={onViewChunks}
                  onViewDetail={onViewDetail}
                />
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3">
                <p className="text-xs text-muted-foreground">
                  {formatAuditDate(document.createdAt)}
                </p>
                <StatusBadge
                  document={document}
                  progressByDocumentId={progressByDocumentId}
                />
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {!documents.length ? (
        isFiltered ? (
          <SearchEmpty
            description="Không có tài liệu nào khớp bộ lọc. Thử từ khóa khác hoặc đặt lại bộ lọc."
            title="Không tìm thấy tài liệu"
          />
        ) : (
          <SearchEmpty
            description="Chưa có tài liệu nào được thêm vào hệ thống."
            title="Không có tài liệu"
          />
        )
      ) : null}

      <Pagination
        className="rounded-none border-x-0 border-b-0 shadow-none"
        currentPage={currentPage}
        onPageChange={onPageChange}
        pageSize={DOCUMENT_PAGE_SIZE}
        totalItems={totalItems}
        totalPages={totalPages}
      />
    </div>
  )
}
