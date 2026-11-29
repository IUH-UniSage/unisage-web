import { ArrowRight } from "lucide-react"
import { Link, useLocation } from "react-router-dom"

import { BrandMark } from "@/components/shared/brand/brand-mark"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { ROUTES } from "@/constants/paths"

/** What the visitor gets by signing in, said as an action rather than "you must sign in". */
export type LoginPrompt = {
  /** Button text: the thing they are about to do. */
  action: string
  description: string
  title: string
}

const DEFAULT_PROMPT: LoginPrompt = {
  action: "Đăng nhập ngay",
  description: "Lưu lại cuộc trò chuyện và gửi yêu cầu hỗ trợ khi cần.",
  title: "Dùng trọn UniSage",
}

type LoginRequiredDialogProps = {
  onOpenChange: (open: boolean) => void
  open: boolean
  prompt?: LoginPrompt
}

/**
 * Shown wherever a signed-out visitor asks for something that needs an account. Signing in comes
 * back to the current path (the sign-in page reads `state.from`).
 */
export function LoginRequiredDialog({
  onOpenChange,
  open,
  prompt = DEFAULT_PROMPT,
}: LoginRequiredDialogProps) {
  const location = useLocation()

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="w-[calc(100%-2rem)] p-6 sm:max-w-md sm:p-8"
        // Radix would ring the close button (it skips links); focus the dialog itself instead.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).focus()
        }}
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark className="size-14" />
          <DialogTitle className="text-xl leading-snug font-bold text-balance text-primary dark:text-info">
            {prompt.title}
          </DialogTitle>
          <DialogDescription className="text-base text-balance">
            {prompt.description}
          </DialogDescription>
          <Button
            asChild
            className="group mt-3 h-11 w-full text-base font-semibold"
          >
            <Link state={{ from: location.pathname }} to={ROUTES.signIn}>
              {prompt.action}
              <ArrowRight
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </Button>
          <Button
            className="w-full text-muted-foreground"
            onClick={() => onOpenChange(false)}
            type="button"
            variant="ghost"
          >
            Để sau
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
