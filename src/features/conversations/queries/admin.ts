import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query"

import { QUERY_POLICIES } from "@/constants/query-policies"
import {
  adminConversationApi,
  type AdminConversationsParams,
  type MessageSearchParams,
} from "@/features/conversations/api/admin-conversation-api"

export const adminConversationKeys = {
  all: ["admin-conversations"] as const,
  detail: (conversationId: string) =>
    [...adminConversationKeys.all, "detail", conversationId] as const,
  messages: (params: MessageSearchParams) =>
    [...adminConversationKeys.all, "messages", params] as const,
  trace: (conversationId: string) =>
    [...adminConversationKeys.all, "trace", conversationId] as const,
  list: (params: AdminConversationsParams) =>
    [...adminConversationKeys.all, "list", params] as const,
}

export function useAdminConversationsQuery(params: AdminConversationsParams) {
  return useQuery({
    ...QUERY_POLICIES.list,
    placeholderData: keepPreviousData,
    queryFn: () => adminConversationApi.getConversations(params),
    queryKey: adminConversationKeys.list(params),
  })
}

export function useAdminConversationQuery(conversationId: string) {
  return useQuery({
    ...QUERY_POLICIES.detail,
    enabled: Boolean(conversationId),
    queryFn: () => adminConversationApi.getConversation(conversationId),
    queryKey: adminConversationKeys.detail(conversationId),
  })
}

export function useMessageSearchQuery(params: MessageSearchParams) {
  return useQuery({
    ...QUERY_POLICIES.list,
    enabled: params.q.length > 0,
    placeholderData: keepPreviousData,
    queryFn: () => adminConversationApi.searchMessages(params),
    queryKey: adminConversationKeys.messages(params),
  })
}

export function useAdminConversationTraceQuery(conversationId: string) {
  return useQuery({
    ...QUERY_POLICIES.detail,
    enabled: Boolean(conversationId),
    queryFn: () => adminConversationApi.getTrace(conversationId),
    queryKey: adminConversationKeys.trace(conversationId),
  })
}

export function useDeleteAdminConversationMutation() {
  return useMutation({
    meta: {
      invalidatesQuery: adminConversationKeys.all,
      successMessage: "Đã xoá hội thoại.",
    },
    mutationFn: (conversationId: string) =>
      adminConversationApi.deleteConversation(conversationId),
  })
}
