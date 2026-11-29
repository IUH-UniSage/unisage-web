import { useParams } from "react-router-dom"

import { AdminConversationWorkspace } from "@/features/conversations"

/** The list and one open conversation are the same screen. */
export function ConversationPage() {
  const { conversationId } = useParams()
  return <AdminConversationWorkspace conversationId={conversationId} />
}
