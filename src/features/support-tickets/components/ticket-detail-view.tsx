import { ArrowLeft, LifeBuoy } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { PageBanner } from "@/components/shared/page/page-banner"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ROUTES } from "@/constants/paths"
import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { TicketDetailContent } from "@/features/support-tickets/components/ticket-detail-content"
import { useMyTicketQuery } from "@/features/support-tickets/queries/use-queries"
import {
  ownerTicketDescription,
  ownerTicketTitle,
} from "@/features/support-tickets/utils/owner-ticket-text"
import { getErrorMessage } from "@/utils/error-handler"

// The requester's own view under /tickets, for everyone including admins: read-only, and "Quay
// lại" always returns to /tickets. Staff update tickets from /admin/tickets/:id.
export function TicketDetailView() {
  const { ticketId } = useParams<{ ticketId: string }>()
  const { data, error, isPending } = useMyTicketQuery(ticketId ?? "")
  // The requester's own wording: no internal ids from a calculation report.
  const ticket = data
    ? {
        ...data,
        description: ownerTicketDescription(data),
        title: ownerTicketTitle(data),
      }
    : undefined
  const backPath = ROUTES.tickets

  return (
    <div className="mx-auto mt-6 mb-8 w-full max-w-[1000px] space-y-6 px-4">
      <PageBanner
        breadcrumbs={[
          { label: "Hỗ trợ", to: ROUTES.tickets },
          { label: ticket?.title ?? "Chi tiết yêu cầu" },
        ]}
        {...tourAnchor(TOUR_ANCHORS.pageHeader)}
        action={
          <Button
            asChild
            className="shrink-0 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            variant="outline"
          >
            <Link to={backPath}>
              <ArrowLeft aria-hidden="true" className="mr-2 size-4" />
              Quay lại danh sách
            </Link>
          </Button>
        }
        description={
          ticket ? ticket.title : isPending ? "Đang tải..." : "Chi tiết yêu cầu"
        }
        eyebrow="Hỗ trợ"
        icon={LifeBuoy}
        title="Chi tiết yêu cầu hỗ trợ"
      />

      <Card className="border bg-card shadow-none">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            {ticket?.title ?? "Nội dung yêu cầu"}
          </CardTitle>
          <CardDescription>
            Theo dõi tình trạng xử lý yêu cầu hỗ trợ của bạn.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {isPending ? (
            <div aria-label="Đang tải chi tiết yêu cầu" className="space-y-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
            </div>
          ) : error ? (
            <div className="space-y-4">
              <p className="rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2.5 text-sm text-destructive">
                {getErrorMessage(error)}
              </p>
              <Button asChild variant="outline">
                <Link to={backPath}>
                  <ArrowLeft aria-hidden="true" className="mr-2 size-4" />
                  Quay lại danh sách yêu cầu
                </Link>
              </Button>
            </div>
          ) : ticket ? (
            <div {...tourAnchor(TOUR_ANCHORS.ticketDetailContent)}>
              <TicketDetailContent ticket={ticket} />
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
