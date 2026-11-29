import { lazy } from "react"
import type { RouteObject } from "react-router-dom"

import { ROUTE_SEGMENTS, ROUTES } from "@/constants/paths"
import { ChatLayout } from "@/layouts/chat-layout"
import { UserLayout } from "@/layouts/user-layout"
import { WorkspacePlaceholderPage } from "@/pages/shared/workspace-placeholder-page"
import { LoginRequiredRoute } from "@/routes/login-required-route"

const UserHomePage = lazy(async () => {
  const { UserHomePage } = await import("@/pages/user/user-home-page")
  return { default: UserHomePage }
})

const KnowledgePage = lazy(async () => {
  const { KnowledgePage } = await import("@/pages/user/knowledge-page")
  return { default: KnowledgePage }
})

const KnowledgeDetailPage = lazy(async () => {
  const { KnowledgeDetailPage } =
    await import("@/pages/user/knowledge-detail-page")
  return { default: KnowledgeDetailPage }
})

const TicketsPage = lazy(async () => {
  const { TicketsPage } = await import("@/pages/user/tickets-page")
  return { default: TicketsPage }
})

const TicketNewPage = lazy(async () => {
  const { TicketNewPage } = await import("@/pages/user/ticket-new-page")
  return { default: TicketNewPage }
})

const TicketDetailPage = lazy(async () => {
  const { TicketDetailPage } = await import("@/pages/user/ticket-detail-page")
  return { default: TicketDetailPage }
})

const ProfilePage = lazy(async () => {
  const { ProfilePage } = await import("@/pages/user/profile-page")
  return { default: ProfilePage }
})

const SharedConversationPage = lazy(async () => {
  const { SharedConversationPage } =
    await import("@/pages/user/shared-conversation-page")
  return { default: SharedConversationPage }
})

const SharedLinksPage = lazy(async () => {
  const { SharedLinksPage } = await import("@/pages/user/shared-links-page")
  return { default: SharedLinksPage }
})

const ChatPage = lazy(async () => {
  const { ChatPage } = await import("@/pages/user/chat-page")
  return { default: ChatPage }
})

// What each gated page offers a signed-out visitor.
const LOGIN_PROMPTS = {
  TicketsPage: {
    action: "Đăng nhập để tạo yêu cầu",
    description:
      "Gửi câu hỏi tới nhà trường và theo dõi phản hồi ngay tại đây.",
    title: "Bạn cần hỗ trợ?",
  },
  TicketNewPage: {
    action: "Đăng nhập và gửi câu hỏi",
    description: "Nhà trường sẽ phản hồi ngay trong trang yêu cầu.",
    title: "Gửi câu hỏi của bạn",
  },
  TicketDetailPage: {
    action: "Đăng nhập để xem phản hồi",
    description: "Xem nhà trường đã trả lời yêu cầu của bạn thế nào.",
    title: "Phản hồi đang chờ bạn",
  },
  SharedLinksPage: {
    action: "Đăng nhập để chia sẻ",
    description: "Gửi liên kết cho bạn bè và thu hồi bất cứ lúc nào.",
    title: "Chia sẻ đoạn chat hay",
  },
  ProfilePage: {
    action: "Đăng nhập để xem hồ sơ",
    description:
      "Xem thông tin cá nhân và những tài liệu bạn được quyền truy cập.",
    title: "Hồ sơ của bạn",
  },
  SharedConversationPage: {
    action: "Đăng nhập để đọc",
    description: "Đọc nội dung và hỏi tiếp từ chỗ họ dừng.",
    title: "Bạn được chia sẻ một đoạn chat",
  },
}

export const userRoutes: RouteObject[] = [
  {
    path: ROUTES.home,
    element: <UserLayout />,
    children: [
      {
        index: true,
        element: <UserHomePage />,
      },
      {
        path: ROUTE_SEGMENTS.knowledge,
        element: <KnowledgePage />,
      },
      {
        path: `${ROUTE_SEGMENTS.knowledge}/:documentId`,
        element: <KnowledgeDetailPage />,
      },
      {
        path: ROUTE_SEGMENTS.tickets,
        element: (
          <LoginRequiredRoute prompt={LOGIN_PROMPTS.TicketsPage}>
            <TicketsPage />
          </LoginRequiredRoute>
        ),
      },
      {
        path: `${ROUTE_SEGMENTS.tickets}/new`,
        element: (
          <LoginRequiredRoute prompt={LOGIN_PROMPTS.TicketNewPage}>
            <TicketNewPage />
          </LoginRequiredRoute>
        ),
      },
      {
        path: `${ROUTE_SEGMENTS.tickets}/:ticketId`,
        element: (
          <LoginRequiredRoute prompt={LOGIN_PROMPTS.TicketDetailPage}>
            <TicketDetailPage />
          </LoginRequiredRoute>
        ),
      },
      {
        path: ROUTE_SEGMENTS.sharedLinks,
        element: (
          <LoginRequiredRoute prompt={LOGIN_PROMPTS.SharedLinksPage}>
            <SharedLinksPage />
          </LoginRequiredRoute>
        ),
      },
      {
        path: ROUTE_SEGMENTS.notifications,
        element: <WorkspacePlaceholderPage title="Thông báo" />,
      },
      {
        path: ROUTE_SEGMENTS.profile,
        element: (
          <LoginRequiredRoute prompt={LOGIN_PROMPTS.ProfilePage}>
            <ProfilePage />
          </LoginRequiredRoute>
        ),
      },
    ],
  },
  {
    // A shared conversation link (UNISAGE-107): signed-in users only; the sign-in page comes back
    // here afterwards (LoginRequiredRoute). Inside the chat shell, so the snapshot reads like
    // the chat itself, with "continue" in place of the composer.
    path: `${ROUTES.share}/:token`,
    element: <ChatLayout />,
    children: [
      {
        index: true,
        element: (
          <LoginRequiredRoute prompt={LOGIN_PROMPTS.SharedConversationPage}>
            <SharedConversationPage />
          </LoginRequiredRoute>
        ),
      },
    ],
  },
  {
    // `/chat` and `/chat/<id>` are one route (optional segment), so opening or leaving a
    // conversation only changes the params: ChatPage and its streaming state stay mounted.
    path: `${ROUTES.chat}/${ROUTE_SEGMENTS.chatConversation}?`,
    element: <ChatLayout />,
    children: [
      {
        index: true,
        element: <ChatPage />,
      },
    ],
  },
]
