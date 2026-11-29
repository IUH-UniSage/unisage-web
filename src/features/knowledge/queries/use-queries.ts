import { useQuery } from "@tanstack/react-query"

import { knowledgeOptions } from "@/features/knowledge/queries/options"

export function usePublicCategoriesQuery() {
  return useQuery(knowledgeOptions.publicCategories())
}

export function usePublicDocumentsQuery() {
  return useQuery(knowledgeOptions.publicDocuments())
}

export function usePublicDocumentFileQuery(documentId: string) {
  return useQuery(knowledgeOptions.documentFile(documentId))
}
