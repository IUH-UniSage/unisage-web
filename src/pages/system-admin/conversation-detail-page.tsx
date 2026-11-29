import { useParams } from "react-router-dom"

import { AdminConversationDetail } from "@/features/conversations"

export function ConversationDetailPage() {
  const { conversationId = "" } = useParams()
  return <AdminConversationDetail conversationId={conversationId} />
}
