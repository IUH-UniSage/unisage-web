import type { LucideIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import { BannerBackdrop } from "@/components/shared/banner-backdrop"
import {
  PageBreadcrumbs,
  type Crumb,
} from "@/components/shared/page/page-breadcrumbs"
import { cn } from "@/lib/utils"

type PageBannerProps = Omit<ComponentProps<"div">, "title"> & {
  action?: ReactNode
  /** Trail after "Trang chủ". Required: every page with a banner shows one. */
  breadcrumbs: Crumb[]
  description?: ReactNode
  eyebrow: string
  icon: LucideIcon
  title: string
}

/** The blue title block at the top of a client page. */
export function PageBanner({
  action,
  breadcrumbs,
  className,
  description,
  eyebrow,
  icon: Icon,
  title,
  ...props
}: PageBannerProps) {
  return (
    <div className={cn("space-y-3", className)}>
      <PageBreadcrumbs items={breadcrumbs} />
      <div
        className="relative isolate flex flex-col gap-4 overflow-hidden rounded-xl p-5 text-white shadow-sm sm:min-h-36 sm:flex-row sm:items-center sm:justify-between sm:p-7"
        {...props}
      >
        <BannerBackdrop />

        <div className="flex min-w-0 items-center gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-full bg-white/15 sm:size-14">
            <Icon aria-hidden="true" className="size-6 sm:size-7" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-white/80">{eyebrow}</p>
            <h1 className="line-clamp-4 text-xl font-bold break-words text-white sm:text-2xl">
              {title}
            </h1>
            {description ? (
              <p className="line-clamp-2 text-sm text-white/80">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {action}
      </div>
    </div>
  )
}
