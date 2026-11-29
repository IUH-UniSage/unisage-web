import { queryOptions } from "@tanstack/react-query"

import { QUERY_POLICIES } from "@/constants/query-policies"
import { knowledgeApi } from "@/features/knowledge/api/knowledge-api"
import { knowledgeKeys } from "@/features/knowledge/queries/keys"

// Both screens render their own error state, so the global toast is suppressed.
export const knowledgeOptions = {
  // `realtime`: the file URL is presigned and expires.
  documentFile: (documentId: string) =>
    queryOptions({
      ...QUERY_POLICIES.realtime,
      enabled: Boolean(documentId),
      meta: { suppressGlobalError: true },
      queryFn: () => knowledgeApi.getDocumentFile(documentId),
      queryKey: knowledgeKeys.documentFile(documentId),
    }),
  publicCategories: () =>
    queryOptions({
      ...QUERY_POLICIES.list,
      meta: { suppressGlobalError: true },
      queryFn: () => knowledgeApi.getPublicCategories(),
      queryKey: knowledgeKeys.publicCategories(),
    }),
  publicDocuments: () =>
    queryOptions({
      ...QUERY_POLICIES.list,
      meta: { suppressGlobalError: true },
      queryFn: () => knowledgeApi.getPublicDocuments(),
      queryKey: knowledgeKeys.publicDocuments(),
    }),
}
