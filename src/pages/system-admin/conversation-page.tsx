import { TOUR_ANCHORS, tourAnchor } from "@/constants/tour-anchors"
import { AdminConversationList } from "@/features/conversations"

export function ConversationPage() {
  return (
    <div className="space-y-4">
      <div {...tourAnchor(TOUR_ANCHORS.pageHeader)}>
        <p className="text-xs font-semibold tracking-[0.12em] text-primary uppercase">
          Quản trị · Hội thoại
        </p>
        <h1 className="mt-1 text-2xl font-bold md:text-3xl">
          Quản lý hội thoại
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
          Cuộc trò chuyện của mọi người dùng và khách - tìm, xem lại và xoá.
        </p>
      </div>

      <AdminConversationList />
    </div>
  )
}
