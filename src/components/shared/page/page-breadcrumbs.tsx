import { Link } from "react-router-dom"

import { ROUTES } from "@/constants/paths"

/** A step in the trail; the last one is the current page and has no `to`. */
export type Crumb = { label: string; to?: string }

/** The trail on client pages. "Trang chủ" is always first, so pages pass only what follows. */
export function PageBreadcrumbs({ items }: { items: Crumb[] }) {
  const trail: Crumb[] = [{ label: "Trang chủ", to: ROUTES.home }, ...items]

  return (
    <nav aria-label="Đường dẫn">
      <ol className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
        {trail.map((crumb, index) => (
          <li
            className={
              crumb.to
                ? "flex shrink-0 items-center gap-2"
                : "flex min-w-0 items-center gap-2"
            }
            key={`${index}-${crumb.label}`}
          >
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {crumb.to ? (
              <Link className="hover:text-primary" to={crumb.to}>
                {crumb.label}
              </Link>
            ) : (
              <span
                aria-current="page"
                className="truncate text-primary dark:text-info"
              >
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
