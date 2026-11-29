import { API_ENDPOINTS } from "@/constants/api-endpoints"
import {
  adminConversationDetailSchema,
  adminConversationPageSchema,
  conversationTraceSchema,
  type AdminConversationDetail,
  type AdminConversationPage,
  type ConversationTrace,
} from "@/features/conversations/schemas/admin-conversation-schemas"
import { httpClient } from "@/lib/axios-client"
import { readSuccessData, type ApiResponse } from "@/utils/api-response"

export type AdminConversationsParams = {
  deleted?: boolean
  guest?: boolean
  limit: number
  // 1-based, like the rest of the UI.
  page: number
  search?: string
}

export const adminConversationApi = {
  async getConversations(
    params: AdminConversationsParams
  ): Promise<AdminConversationPage> {
    const response = await httpClient.get<ApiResponse<AdminConversationPage>>(
      API_ENDPOINTS.adminConversations.conversations,
      { params }
    )
    return readSuccessData(response.data, adminConversationPageSchema)
  },

  async getConversation(
    conversationId: string
  ): Promise<AdminConversationDetail> {
    const response = await httpClient.get<ApiResponse<AdminConversationDetail>>(
      API_ENDPOINTS.adminConversations.conversation(conversationId)
    )
    return readSuccessData(response.data, adminConversationDetailSchema)
  },

  async getTrace(conversationId: string): Promise<ConversationTrace> {
    const response = await httpClient.get<ApiResponse<ConversationTrace>>(
      API_ENDPOINTS.adminConversations.trace(conversationId)
    )
    return readSuccessData(response.data, conversationTraceSchema)
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await httpClient.delete(
      API_ENDPOINTS.adminConversations.conversation(conversationId)
    )
  },
}
