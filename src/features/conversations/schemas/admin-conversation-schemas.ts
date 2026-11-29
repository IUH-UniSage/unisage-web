import { z } from "zod"

import { messageSchema } from "@/features/chat/schemas/chat-schemas"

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
