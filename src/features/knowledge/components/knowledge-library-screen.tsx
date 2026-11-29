import { ArrowRight, BookMarked, FileText, Search } from "lucide-react"
import { useEffect, useRef } from "react"
import { Link, useSearchParams } from "react-router-dom"

import { Pagination } from "@/components/shared/list/pagination"
import { PageBanner } from "@/components/shared/page/page-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { knowledgeDocumentPath, ROUTES } from "@/constants/paths"
import { usePublicDocumentsQuery } from "@/features/knowledge/queries/use-queries"
import { filterDocuments } from "@/features/knowledge/utils/filter-documents"
import { formatDate } from "@/utils/date"

const PAGE_SIZE = 20

export function KnowledgeLibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const keyword = searchParams.get("q") ?? ""
  const category = searchParams.get("category") ?? ""
  const { data, isError, isPending, refetch } = usePublicDocumentsQuery()

  // The box is uncontrolled: typing changes nothing until Enter. This keeps it in step when the
  // URL changes by itself (back button, "Xem tất cả tài liệu").
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (searchRef.current) searchRef.current.value = keyword
  }, [keyword])

  const setFilter = (name: "category" | "q", value: string) => {
    setSearchParams(
      (current) => {
        if (value) current.set(name, value)
        else current.delete(name)
        current.delete("page")
        return current
      },
      { replace: true }
    )
  }

  const categories = [
    ...new Set((data ?? []).flatMap((item) => item.categoryName ?? [])),
  ]
    // The catch-all "Khác" always goes last.
    .sort(
      (a, b) =>
        Number(a === "Khác") - Number(b === "Khác") || a.localeCompare(b, "vi")
    )
  const documents = filterDocuments(data ?? [], keyword, category)
  const totalPages = Math.max(1, Math.ceil(documents.length / PAGE_SIZE))
  const page = Math.min(
    Math.max(1, Number(searchParams.get("page")) || 1),
    totalPages
  )
  const pageDocuments = documents.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  )

  const goToPage = (next: number) => {
    setSearchParams((current) => {
      current.set("page", String(next))
      return current
    })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="mx-auto mt-6 mb-8 w-full max-w-[1200px] px-4">
      <PageBanner
        breadcrumbs={[{ label: "Thư viện tri thức" }]}
        description="Tài liệu công khai của nhà trường. Ai cũng xem được, không cần đăng nhập."
        eyebrow="Tra cứu"
        icon={BookMarked}
        title="Thư viện tri thức"
      />

      <form
        className="relative mt-6"
        onSubmit={(event) => {
          event.preventDefault()
          setFilter("q", searchRef.current?.value.trim() ?? "")
        }}
        role="search"
      >
        <Search
          aria-hidden="true"
          className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          aria-label="Tìm tài liệu"
          className="h-11 pl-9"
          defaultValue={keyword}
          enterKeyHint="search"
          placeholder="Nhập từ khóa rồi nhấn Enter..."
          ref={searchRef}
          type="search"
        />
      </form>

      {categories.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {["", ...categories].map((item) => (
            <Button
              aria-pressed={category === item}
              key={item || "all"}
              onClick={() => setFilter("category", item)}
              size="sm"
              variant={category === item ? "default" : "outline"}
            >
              {item || "Tất cả"} (
              {item
                ? data?.filter((row) => row.categoryName === item).length
                : data?.length}
              )
            </Button>
          ))}
        </div>
      ) : null}

      <div className="mt-6 grid gap-3">
        {isPending ? (
          <>
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </>
        ) : isError ? (
          <div className="py-10 text-center">
            <p className="text-sm text-muted-foreground">
              Không tải được danh sách tài liệu.
            </p>
            <Button
              className="mt-3"
              onClick={() => void refetch()}
              variant="outline"
            >
              Thử lại
            </Button>
          </div>
        ) : documents.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {data.length === 0
                ? "Chưa có tài liệu công khai nào."
                : "Không tìm thấy tài liệu phù hợp."}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {data.length > 0 ? (
                <Button onClick={() => setSearchParams({})} variant="outline">
                  Xem tất cả tài liệu
                </Button>
              ) : null}
              <Button asChild>
                <Link to={ROUTES.chat}>Hỏi UniSage</Link>
              </Button>
            </div>
          </div>
        ) : (
          pageDocuments.map((document) => (
            <Link
              className="group rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
              key={document.id}
              to={knowledgeDocumentPath(document.id)}
            >
              <Card className="py-0 shadow-none transition-colors group-hover:border-primary/30">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary dark:text-info">
                    <FileText aria-hidden="true" className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold break-words">
                      {document.title}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {document.fileType ? (
                        <Badge variant="secondary">{document.fileType}</Badge>
                      ) : null}
                      {document.categoryName ? (
                        <span>{document.categoryName}</span>
                      ) : null}
                      {document.departmentName ? (
                        <span>{document.departmentName}</span>
                      ) : null}
                      {document.updatedAt ? (
                        <span>Cập nhật {formatDate(document.updatedAt)}</span>
                      ) : null}
                    </div>
                  </div>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-primary dark:text-info"
                  />
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      <Pagination
        className="mt-4"
        currentPage={page}
        onPageChange={goToPage}
        pageSize={PAGE_SIZE}
        totalItems={documents.length}
        totalPages={totalPages}
      />
    </div>
  )
}
