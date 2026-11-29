export const knowledgeKeys = {
  all: ["knowledge"] as const,
  documentFile: (documentId: string) =>
    [...knowledgeKeys.all, "document-file", documentId] as const,
  publicCategories: () => [...knowledgeKeys.all, "public-categories"] as const,
  publicDocuments: () => [...knowledgeKeys.all, "public-documents"] as const,
}
