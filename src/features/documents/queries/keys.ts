import type { DocumentListFilters } from "@/features/documents/api/document-api"

export const documentKeys = {
  all: ["document"] as const,
  chunks: (id: string, page: number, limit: number) =>
    [...documentKeys.all, "chunks", id, { limit, page }] as const,
  detail: (id: string) => [...documentKeys.all, "detail", id] as const,
  indexedChunks: (id: string, page: number, limit: number) =>
    [...documentKeys.all, "indexedChunks", id, { limit, page }] as const,
  list: (page: number, limit: number, filters: DocumentListFilters = {}) =>
    [...documentKeys.all, "list", { ...filters, limit, page }] as const,
  versions: (id: string) => [...documentKeys.all, "versions", id] as const,
}
