import { Flag } from "lucide-react"
import { useState } from "react"

import { LoginRequiredDialog } from "@/components/shared/dialog/login-required-dialog"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAuth } from "@/features/auth/hooks/use-auth"
import type { Message } from "@/features/chat/schemas/chat-schemas"
import { CreateTicketDialog } from "@/features/support-tickets/components/create-ticket-dialog"
import { cn } from "@/lib/utils"

type ReportMessageButtonProps = {
  // True while the reply is still streaming or its ids are not the server's yet.
  disabled?: boolean
  message: Message
  questionText: string | null
}

// Sits beside the copy button under an assistant reply. Guests are asked to
// sign in; a reply that already has a ticket stays disabled (the ticket id
// comes back on the message, so this survives a reload).
export function ReportMessageButton({
  disabled = false,
  message,
  questionText,
}: ReportMessageButtonProps) {
  const { session } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const isSent = Boolean(message.ticketId)
  const label = isSent ? "Đã tạo yêu cầu hỗ trợ" : "Tạo yêu cầu hỗ trợ"

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            aria-label={label}
            className="size-7 text-muted-foreground hover:text-foreground"
            disabled={isSent || disabled}
            onClick={() => setIsOpen(true)}
            size="icon"
            variant="ghost"
          >
            <Flag
              className={cn("size-4", isSent && "fill-current text-amber-500")}
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      {session ? (
        <CreateTicketDialog
          defaultTitle={(questionText ?? "").trim()}
          messageId={message.id}
          onOpenChange={setIsOpen}
          open={isOpen}
        />
      ) : (
        <LoginRequiredDialog
          onOpenChange={setIsOpen}
          open={isOpen}
          prompt={{
            action: "Đăng nhập và gửi câu hỏi",
            description:
              "Gửi câu trả lời này cho nhà trường kiểm tra và phản hồi.",
            title: "Câu trả lời chưa đúng?",
          }}
        />
      )}
    </>
  )
}
