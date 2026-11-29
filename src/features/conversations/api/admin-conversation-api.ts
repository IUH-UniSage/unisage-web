import { API_ENDPOINTS } from "@/constants/api-endpoints"
import {
  adminConversationDetailSchema,
  adminConversationPageSchema,
  conversationTraceSchema,
  messageHitPageSchema,
  type AdminConversationDetail,
  type AdminConversationPage,
  type ConversationTrace,
  type MessageHitPage,
} from "@/features/conversations/schemas/admin-conversation-schemas"
import { httpClient } from "@/lib/axios-client"
import { readSuccessData, type ApiResponse } from "@/utils/api-response"

export type MessageSearchParams = {
  conversationId?: string
  limit: number
  page: number
  q: string
  role?: "ASSISTANT" | "USER"
}

export type AdminConversationsParams = {
  accessLevel?: number
  departmentId?: string
  role?: string
  deleted?: boolean
  fromDate?: string
  guest?: boolean
  hasError?: boolean
  hasTicket?: boolean
  toDate?: string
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

  async searchMessages(params: MessageSearchParams): Promise<MessageHitPage> {
    const response = await httpClient.get<ApiResponse<MessageHitPage>>(
      API_ENDPOINTS.adminConversations.messages,
      { params }
    )
    return readSuccessData(response.data, messageHitPageSchema)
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
