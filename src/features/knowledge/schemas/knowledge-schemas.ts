import { z } from "zod"

export const publicDocumentSchema = z.object({
  categoryName: z.string().nullish(),
  departmentName: z.string().nullish(),
  fileType: z.string().nullish(),
  id: z.uuid(),
  title: z.string(),
  updatedAt: z.string().nullish(),
})

export const publicDocumentFileSchema = z.object({
  fileName: z.string().nullish(),
  fileType: z.string().nullish(),
  fileUrl: z.string().nullish(),
  id: z.uuid(),
  title: z.string(),
})

export const publicCategorySchema = z.object({
  description: z.string().nullish(),
  documentCount: z.number().int(),
  name: z.string(),
})

export type PublicCategory = z.infer<typeof publicCategorySchema>
export type PublicDocument = z.infer<typeof publicDocumentSchema>
export type PublicDocumentFile = z.infer<typeof publicDocumentFileSchema>
