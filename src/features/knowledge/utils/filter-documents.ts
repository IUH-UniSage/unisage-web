import type { PublicDocument } from "@/features/knowledge/schemas/knowledge-schemas"

/** Lowercase, no Vietnamese diacritics, `_`/`-` as spaces: "HOC_VU" matches "học vụ". */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[_\-\s]+/g, " ")
    .trim()
}

export function filterDocuments(
  documents: PublicDocument[],
  keyword: string,
  category: string
): PublicDocument[] {
  const needle = normalizeSearchText(keyword)

  return documents.filter((document) => {
    if (category && document.categoryName !== category) return false
    const haystack = [
      document.title,
      document.categoryName,
      document.departmentName,
    ].join(" ")

    return normalizeSearchText(haystack).includes(needle)
  })
}
