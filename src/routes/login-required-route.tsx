import type { ReactNode } from "react"
import { useLocation, useNavigate } from "react-router-dom"

import {
  LoginRequiredDialog,
  type LoginPrompt,
} from "@/components/shared/dialog/login-required-dialog"
import { ROUTES } from "@/constants/paths"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { PrivateRoute } from "@/routes/private-route"

/**
 * PrivateRoute for client pages: a signed-out visitor is told why instead of being thrown to the
 * sign-in page. Staff areas keep PrivateRoute's redirect.
 */
export function LoginRequiredRoute({
  children,
  prompt,
}: {
  children: ReactNode
  /** What signing in gets the visitor on this page. */
  prompt?: LoginPrompt
}) {
  const { status } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  // "default" is the first entry of the tab: there is nothing to go back to.
  const dismiss = () => {
    if (location.key === "default") void navigate(ROUTES.home)
    else void navigate(-1)
  }

  if (status === "unauthenticated") {
    return (
      <div className="min-h-[60svh]">
        <LoginRequiredDialog onOpenChange={dismiss} open prompt={prompt} />
      </div>
    )
  }

  return <PrivateRoute>{children}</PrivateRoute>
}
