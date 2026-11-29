import { useState } from "react"
import { useSearchParams } from "react-router-dom"

import { usePermissions } from "@/features/auth/hooks/use-permissions"
import { PERMISSION_POLICIES } from "@/features/auth/utils/permission-policies"
import type { DocumentListFilters } from "@/features/documents/api/document-api"
import { useDeleteDocumentMutation } from "@/features/documents/queries/use-mutations"
import { useDocumentsQuery } from "@/features/documents/queries/use-queries"
import {
  docStatusSchema,
  type Document,
} from "@/features/documents/schemas/document-schemas"
import { useResourcePermissions } from "@/hooks/use-resource-permissions"

export const DOCUMENT_PAGE_SIZE = 10

/** "all" in a select means "don't filter on this". */
export const ALL_FILTER = "all"

const PARAM_DEFAULTS = {
  category: ALL_FILTER,
  department: ALL_FILTER,
  page: "1",
  search: "",
  status: ALL_FILTER,
} as const

type Param = keyof typeof PARAM_DEFAULTS

const URL_PARAM_KEYS = {
  category: "category",
  department: "department",
  page: "page",
  search: "q",
  status: "status",
} as const satisfies Record<Param, string>

export type DocumentFilterValues = {
  category: string
  department: string
  search: string
  status: string
}

function toApiFilters(values: DocumentFilterValues): DocumentListFilters {
  const status = docStatusSchema.safeParse(values.status)
  return {
    categoryId: values.category === ALL_FILTER ? undefined : values.category,
    departmentId:
      values.department === ALL_FILTER ? undefined : values.department,
    q: values.search.trim() || undefined,
    status: status.success ? status.data : undefined,
  }
}

export function useDocumentDashboard() {
  const [searchParams, setSearchParams] = useSearchParams()

  const getParam = (key: Param) =>
    searchParams.get(URL_PARAM_KEYS[key]) ?? PARAM_DEFAULTS[key]

  const setParams = (updates: Partial<Record<Param, string>>) => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const key of Object.keys(updates) as Param[]) {
          const value = updates[key]
          const urlKey = URL_PARAM_KEYS[key]
          if (value === undefined || value === PARAM_DEFAULTS[key]) {
            next.delete(urlKey)
          } else {
            next.set(urlKey, value)
          }
        }
        return next
      },
      { replace: true }
    )
  }

  const parsedPage = Number.parseInt(getParam("page"), 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1

  // Applied filters live in the URL, so a refresh or a shared link keeps them.
  const applied: DocumentFilterValues = {
    category: getParam("category"),
    department: getParam("department"),
    search: getParam("search"),
    status: getParam("status"),
  }
  // What the toolbar shows before "Lọc" (selects apply on change, see ListToolbar).
  const [pending, setPending] = useState<DocumentFilterValues>(applied)

  const isFiltered =
    applied.search.trim() !== "" ||
    applied.status !== ALL_FILTER ||
    applied.category !== ALL_FILTER ||
    applied.department !== ALL_FILTER

  const documentsQuery = useDocumentsQuery(
    page,
    DOCUMENT_PAGE_SIZE,
    toApiFilters(applied)
  )
  const deleteDocument = useDeleteDocumentMutation()
  const { canCreate, canDelete, canUpdate } = useResourcePermissions("document")
  const { canAny } = usePermissions()
  const canProcess = canAny(PERMISSION_POLICIES.ingesterProcessing)

  const [deletingDocument, setDeletingDocument] = useState<Document>()

  const documents = documentsQuery.data?.data ?? []
  const totalItems = documentsQuery.data?.totalItems ?? 0
  const totalPages = Math.max(1, documentsQuery.data?.totalPages ?? 1)

  const setPage = (next: number) => setParams({ page: String(next) })

  const setFilter = (key: keyof DocumentFilterValues, value: string) =>
    setPending((current) => ({ ...current, [key]: value }))

  const applyFilters = () =>
    setParams({
      category: pending.category,
      department: pending.department,
      page: PARAM_DEFAULTS.page,
      search: pending.search.trim(),
      status: pending.status,
    })

  const resetFilters = () => {
    const defaults: DocumentFilterValues = {
      category: PARAM_DEFAULTS.category,
      department: PARAM_DEFAULTS.department,
      search: PARAM_DEFAULTS.search,
      status: PARAM_DEFAULTS.status,
    }
    setPending(defaults)
    setParams({ ...defaults, page: PARAM_DEFAULTS.page })
  }

  const requestDelete = (document: Document) => setDeletingDocument(document)

  const closeDeleteDialog = () => setDeletingDocument(undefined)

  const confirmDelete = async () => {
    if (!deletingDocument) return

    await deleteDocument.mutateAsync(deletingDocument.id)
    setDeletingDocument(undefined)

    if (documents.length === 1 && page > 1) {
      setPage(page - 1)
    }
  }

  return {
    applyFilters,
    canCreate,
    canDelete,
    canProcess,
    canUpdate,
    closeDeleteDialog,
    confirmDelete,
    deletingDocument,
    documents,
    filters: pending,
    isDeleting: deleteDocument.isPending,
    isFiltered,
    isPending: documentsQuery.isPending,
    page,
    requestDelete,
    resetFilters,
    setFilter,
    setPage,
    totalItems,
    totalPages,
  }
}
