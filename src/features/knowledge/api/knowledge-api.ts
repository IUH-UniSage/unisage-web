import { z } from "zod"

import { API_ENDPOINTS } from "@/constants/api-endpoints"
import {
  publicCategorySchema,
  publicDocumentFileSchema,
  publicDocumentSchema,
  type PublicCategory,
  type PublicDocument,
  type PublicDocumentFile,
} from "@/features/knowledge/schemas/knowledge-schemas"
import { httpClient } from "@/lib/axios-client"
import { readSuccessData } from "@/utils/api-response"
import type { ApiResponse } from "@/utils/api-response"

export const knowledgeApi = {
  async getPublicCategories(): Promise<PublicCategory[]> {
    const response = await httpClient.get<ApiResponse<PublicCategory[]>>(
      API_ENDPOINTS.categories.publicCategories
    )

    return readSuccessData(response.data, z.array(publicCategorySchema))
  },

  async getDocumentFile(documentId: string): Promise<PublicDocumentFile> {
    const response = await httpClient.get<ApiResponse<PublicDocumentFile>>(
      API_ENDPOINTS.documents.documentCitation(documentId)
    )

    return readSuccessData(response.data, publicDocumentFileSchema)
  },

  async getPublicDocuments(): Promise<PublicDocument[]> {
    const response = await httpClient.get<ApiResponse<PublicDocument[]>>(
      API_ENDPOINTS.documents.publicDocuments
    )

    return readSuccessData(response.data, z.array(publicDocumentSchema))
  },
}
