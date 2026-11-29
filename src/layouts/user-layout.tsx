import { LayoutDashboard, Menu, UserRound } from "lucide-react"
import { Suspense, useLayoutEffect } from "react"
import { Link, NavLink, Outlet, useLocation } from "react-router-dom"

import { BannerBackdrop } from "@/components/shared/banner-backdrop"
import { BrandLogo } from "@/components/shared/brand/brand-logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { UserAccountMenu } from "@/components/shared/navigation/user-account-menu"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ROUTES } from "@/constants/paths"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { LogoutButton } from "@/features/auth/components/logout-button"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { ClientOverviewTour, ClientTourButton } from "@/features/product-tour"

const userNavigation = [
  {
    label: "Trợ lý UniSage",
    to: ROUTES.chat,
  },
  {
    label: "Thư viện tri thức",
    to: ROUTES.knowledge,
  },
  {
    label: "Hỗ trợ",
    to: ROUTES.tickets,
  },
]

function UserNavigation({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav
      {...(mobile ? {} : tourAnchor(TOUR_ANCHORS.userNav))}
      aria-label="Điều hướng người dùng"
    >
      <ul
        className={mobile ? "flex flex-col items-stretch" : "flex items-center"}
      >
        {userNavigation.map((item) => (
          <li key={item.label}>
            {/* NavLink sets aria-current="page" on the section being viewed, detail pages
                included; the active look hangs off that attribute. */}
            <NavLink
              className={
                mobile
                  ? "flex min-h-14 items-center border-b border-primary/10 px-5 text-[14px] font-semibold text-primary uppercase transition-colors hover:bg-secondary hover:text-primary aria-[current=page]:border-l-4 aria-[current=page]:border-l-primary aria-[current=page]:bg-secondary dark:text-white/82 dark:hover:bg-white/8 dark:aria-[current=page]:bg-white/8"
                  : "flex h-11 items-center px-3 text-[14px] font-semibold whitespace-nowrap text-primary uppercase transition-colors hover:bg-primary hover:text-knowledge focus-visible:bg-primary focus-visible:text-knowledge aria-[current=page]:bg-primary aria-[current=page]:text-knowledge xl:px-4 dark:text-white/82"
              }
              to={item.to}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function UserLayout() {
  const { session } = useAuth()
  const location = useLocation()
  const isInAdmin = location.pathname.startsWith(ROUTES.admin)

  // A new page starts at the top; the router keeps the old scroll position otherwise. Keyed on
  // the path only, so filtering within a page does not jump.
  // Before paint, so the old scroll position never flashes on the new page.
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-svh bg-background">
      <ClientOverviewTour />
      <header className="sticky top-0 z-30 shadow-[0_8px_24px_rgb(21_56_152_/_0.08)]">
        <div className="hidden bg-sidebar text-white lg:block dark:border-b dark:border-white/[0.05]">
          <div className="mx-auto flex h-10 max-w-[1200px] items-center px-4 text-[11px] font-medium">
            <p className="truncate tracking-[0.02em]">
              UniSage · Hỏi đúng nguồn, hiểu đúng quy định
            </p>
          </div>
        </div>

        <div className="border-b border-primary/10 bg-sidebar lg:bg-card lg:dark:border-white/[0.05] lg:dark:bg-card/95 lg:dark:backdrop-blur-xl">
          <div className="mx-auto flex h-20 max-w-[1200px] items-center px-4">
            <Link
              aria-label="Trang chủ UniSage"
              className="shrink-0 rounded-xl outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary lg:w-[310px] xl:w-[400px]"
              to={ROUTES.home}
            >
              <BrandLogo
                className="lg:hidden"
                inverse
                workspace="Trợ lý học thuật"
              />
              <BrandLogo
                className="hidden lg:flex"
                size="lg"
                workspace="Trợ lý học thuật"
              />
            </Link>

            <div className="hidden lg:block">
              <UserNavigation />
            </div>

            {/* The tour button exists on some pages only: it sits left of the rest, so the
                theme toggle and avatar keep their place from page to page. */}
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <ClientTourButton
                className="text-white hover:bg-white/10 hover:text-white lg:text-foreground lg:hover:bg-accent lg:hover:text-accent-foreground"
                pathname={location.pathname}
              />

              <div className="hidden items-center gap-1 lg:flex">
                <ThemeToggle />
                {session ? (
                  <UserAccountMenu />
                ) : (
                  <Button
                    {...tourAnchor(TOUR_ANCHORS.userSignIn)}
                    asChild
                    size="sm"
                  >
                    <Link to={ROUTES.signIn}>Đăng nhập</Link>
                  </Button>
                )}
              </div>

              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    {...tourAnchor(TOUR_ANCHORS.userMobileMenu)}
                    aria-label="Mở điều hướng"
                    className="text-white hover:bg-white/10 hover:text-white lg:hidden"
                    size="icon"
                    variant="ghost"
                  >
                    <Menu aria-hidden="true" className="size-8" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  className="w-[82vw] max-w-[360px] gap-0 border-l-0 p-0"
                  showCloseButton={false}
                  side="right"
                >
                  <SheetHeader className="relative isolate flex h-28 justify-center overflow-hidden px-5 py-0 text-white">
                    <BannerBackdrop />
                    <SheetTitle className="sr-only">
                      Điều hướng người dùng
                    </SheetTitle>
                    <BrandLogo inverse workspace="Trợ lý học thuật" />
                    <SheetClose asChild>
                      <Button
                        aria-label="Đóng điều hướng"
                        className="absolute top-1/2 right-4 -translate-y-1/2 rounded-full bg-white/10 text-white hover:bg-white/20 hover:text-white"
                        size="icon"
                        variant="ghost"
                      >
                        <span
                          aria-hidden="true"
                          className="text-2xl leading-none"
                        >
                          ×
                        </span>
                      </Button>
                    </SheetClose>
                  </SheetHeader>
                  <div>
                    <UserNavigation mobile />
                  </div>

                  <div className="mt-auto border-t border-primary/10 p-5">
                    {session ? (
                      <>
                        <Link
                          className="flex min-h-11 items-center gap-3 text-sm font-medium text-primary"
                          to={ROUTES.profile}
                        >
                          <UserRound aria-hidden="true" className="size-4" />
                          Hồ sơ và quyền truy cập
                        </Link>
                        {isInAdmin || !session.isSystemRole ? null : (
                          <Link
                            className="flex min-h-11 items-center gap-3 text-sm font-medium text-primary"
                            to={ROUTES.admin}
                          >
                            <LayoutDashboard
                              aria-hidden="true"
                              className="size-4"
                            />
                            Trang quản trị
                          </Link>
                        )}
                      </>
                    ) : (
                      <Button asChild>
                        <Link to={ROUTES.signIn}>Đăng nhập</Link>
                      </Button>
                    )}
                    <div className="mt-3 flex min-h-11 items-center justify-between border-t border-primary/10 pt-3 text-sm font-medium text-primary">
                      <span>Giao diện</span>
                      <ThemeToggle />
                    </div>
                    {session ? (
                      <LogoutButton
                        className="mt-2 w-full justify-start"
                        variant="ghost"
                      />
                    ) : null}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Its own boundary keeps the header on screen while a page's code loads. */}
        <Suspense fallback={<div className="min-h-svh" />}>
          <div
            className="animate-in duration-300 fade-in motion-reduce:animate-none"
            key={location.pathname}
          >
            <Outlet />
          </div>
        </Suspense>
      </main>
    </div>
  )
}
