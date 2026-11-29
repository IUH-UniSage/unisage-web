import { z } from "zod"

import { messageSchema } from "@/features/chat/schemas/chat-schemas"
import {
  ticketContextChunkSchema,
  ticketWebSourceSchema,
} from "@/features/support-tickets/schemas/ticket-schemas"

// Mirrors the backend `/admin/conversations` responses.
export const adminConversationSchema = z.object({
  createdAt: z.string(),
  deletedAt: z.string().nullish(),
  guest: z.boolean(),
  id: z.uuid(),
  messageCount: z.number().int().nonnegative(),
  ownerCode: z.string().nullish(),
  ownerEmail: z.string().nullish(),
  ownerId: z.uuid().nullish(),
  ownerName: z.string().nullish(),
  title: z.string().nullish(),
  updatedAt: z.string().nullish(),
})

export type AdminConversation = z.infer<typeof adminConversationSchema>

export const adminConversationPageSchema = z.object({
  data: z.array(adminConversationSchema),
  limit: z.number().int().nonnegative(),
  page: z.number().int().nonnegative(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
})

export type AdminConversationPage = z.infer<typeof adminConversationPageSchema>

export const adminConversationDetailSchema = z.object({
  conversation: adminConversationSchema,
  // The backend omits nothing the chat renderer needs; absent fields are null.
  messages: z.array(
    messageSchema.extend({
      chatModelId: z
        .uuid()
        .nullish()
        .transform((value) => value ?? null),
      retrievalScore: z
        .number()
        .nullish()
        .transform((value) => value ?? null),
    })
  ),
})

export type AdminConversationDetail = z.infer<
  typeof adminConversationDetailSchema
>

// GET /admin/conversations/{id}/trace. Permissions are the current ones.
export const documentAccessSchema = z.object({
  allowed: z.boolean(),
  deleted: z.boolean(),
  departmentName: z.string().nullish(),
  documentId: z.string(),
  found: z.boolean(),
  isPublic: z.boolean(),
  minAccessLevel: z.number().int().nullish(),
  reason: z.enum([
    "PUBLIC",
    "SUPER_ADMIN",
    "DEPARTMENT_GRANTED",
    "GUEST_NOT_PUBLIC",
    "NO_DEPARTMENT_GRANT",
    "LEVEL_TOO_LOW",
    "DOCUMENT_NOT_FOUND",
  ]),
  status: z.string().nullish(),
  title: z.string().nullish(),
})

export type DocumentAccess = z.infer<typeof documentAccessSchema>

export const conversationTraceSchema = z.object({
  answers: z.array(
    z.object({
      chunks: z.array(ticketContextChunkSchema),
      messageId: z.uuid(),
      traceId: z.string().nullish(),
      webSources: z.array(ticketWebSourceSchema),
    })
  ),
  documents: z.array(documentAccessSchema),
  owner: z.object({
    departments: z.array(
      z.object({
        accessLevel: z.number().int(),
        departmentId: z.string(),
        departmentName: z.string(),
      })
    ),
    guest: z.boolean(),
    roleName: z.string().nullish(),
    superAdmin: z.boolean(),
  }),
})

export type ConversationTrace = z.infer<typeof conversationTraceSchema>
