import { describe, expect, it } from "vitest"

import { filterDocuments } from "@/features/knowledge/utils/filter-documents"

const documents = [
  { categoryName: "HOC_VU", id: "1", title: "Quyet Dinh 1035 - Hoc phi" },
  { categoryName: "Khác", id: "2", title: "Đăng ký ký túc xá" },
]

const ids = (keyword: string, category = "") =>
  filterDocuments(documents, keyword, category).map((item) => item.id)

describe("filterDocuments", () => {
  it("ignores diacritics and separators", () => {
    expect(ids("học phí")).toEqual(["1"])
    expect(ids("học vụ")).toEqual(["1"])
    expect(ids("dang ky")).toEqual(["2"])
  })

  it("narrows by category and returns everything for an empty search", () => {
    expect(ids("")).toEqual(["1", "2"])
    expect(ids("", "Khác")).toEqual(["2"])
  })
})
