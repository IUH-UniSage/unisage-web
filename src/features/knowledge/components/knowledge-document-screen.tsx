import { ArrowLeft, BookMarked, Download, FileText, Tag } from "lucide-react"
import { Link, useParams } from "react-router-dom"

import { DocumentFilePreview } from "@/components/shared/document-file-preview"
import { NoDataIcon } from "@/components/shared/no-data-icon"
import { PageBanner } from "@/components/shared/page/page-banner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  knowledgeCategoryPath,
  knowledgeDocumentPath,
  ROUTES,
} from "@/constants/paths"
import {
  usePublicDocumentFileQuery,
  usePublicDocumentsQuery,
} from "@/features/knowledge/queries/use-queries"
import type { PublicDocument } from "@/features/knowledge/schemas/knowledge-schemas"
import { formatDate } from "@/utils/date"

const SIDEBAR_SIZE = 5
const RELATED_SIZE = 6

function DocumentLinks({ documents }: { documents: PublicDocument[] }) {
  return documents.map((item) => (
    <Link
      className="flex items-start gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-primary/30"
      key={item.id}
      to={knowledgeDocumentPath(item.id)}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary dark:text-info">
        <FileText aria-hidden="true" className="size-4" />
      </span>
      <span className="min-w-0">
        {item.updatedAt ? (
          <span className="block text-xs text-muted-foreground">
            {formatDate(item.updatedAt)}
          </span>
        ) : null}
        <span className="line-clamp-2 text-sm font-medium break-words">
          {item.title}
        </span>
      </span>
    </Link>
  ))
}

export function KnowledgeDocumentPage() {
  const { documentId = "" } = useParams()
  const { data, isError, isPending } = usePublicDocumentFileQuery(documentId)
  // The same list the library shows: it supplies the date, category and the side links.
  const documents = usePublicDocumentsQuery().data ?? []

  const current = documents.find((item) => item.id === documentId)
  const others = documents.filter((item) => item.id !== documentId)
  const related = others
    .filter(
      (item) =>
        current?.categoryName && item.categoryName === current.categoryName
    )
    .slice(0, RELATED_SIZE)

  const categoryCounts = new Map<string, number>()
  for (const { categoryName } of documents) {
    if (categoryName) {
      categoryCounts.set(
        categoryName,
        (categoryCounts.get(categoryName) ?? 0) + 1
      )
    }
  }

  return (
    <div className="mx-auto mt-6 mb-8 w-full max-w-[1200px] px-4">
      <PageBanner
        breadcrumbs={[
          { label: "Thư viện tri thức", to: ROUTES.knowledge },
          { label: data?.title ?? "Tài liệu" },
        ]}
        action={
          <Button
            asChild
            className="shrink-0 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            variant="outline"
          >
            <Link to={ROUTES.knowledge}>
              <ArrowLeft aria-hidden="true" className="mr-2 size-4" />
              Quay lại thư viện
            </Link>
          </Button>
        }
        className="mb-6"
        description={[
          current?.departmentName,
          current?.updatedAt ? `Cập nhật ${formatDate(current.updatedAt)}` : "",
        ]
          .filter(Boolean)
          .join(" · ")}
        eyebrow={current?.categoryName ?? "Thư viện tri thức"}
        icon={BookMarked}
        title={data?.title ?? (isPending ? "Đang tải..." : "Tài liệu")}
      />

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          {isPending ? (
            <Skeleton className="h-[85svh] min-h-125 rounded-xl" />
          ) : isError ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Không mở được tài liệu. Tài liệu có thể đã bị gỡ hoặc không công
              khai.
            </p>
          ) : (
            <Card className="gap-0 overflow-hidden py-0">
              <CardContent className="p-3 md:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-primary dark:text-info">
                    <FileText aria-hidden="true" className="size-5" />
                    Tài liệu đính kèm
                  </h2>
                  {data.fileUrl ? (
                    <Button asChild variant="outline">
                      <a href={data.fileUrl} rel="noreferrer" target="_blank">
                        <Download aria-hidden="true" />
                        Xem và tải xuống
                      </a>
                    </Button>
                  ) : null}
                </div>
                {data.fileUrl ? (
                  <div className="h-[85svh] min-h-125 overflow-hidden rounded-xl border">
                    <DocumentFilePreview
                      fill
                      fileType={data.fileType}
                      fileUrl={data.fileUrl}
                      title={data.title}
                    />
                  </div>
                ) : (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    Tài liệu này chưa có tệp đính kèm.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* After the document on mobile, left column on desktop. */}
        <aside className="grid min-w-0 content-start gap-6 lg:col-start-1 lg:row-start-1">
          {others.length > 0 ? (
            <section className="grid gap-3">
              <h2 className="font-bold text-primary uppercase dark:text-info">
                Tài liệu mới
              </h2>
              <DocumentLinks documents={others.slice(0, SIDEBAR_SIZE)} />
            </section>
          ) : null}
          {categoryCounts.size > 0 ? (
            <section className="overflow-hidden rounded-xl border bg-card">
              <h2 className="flex items-center gap-2 bg-primary px-4 py-3 text-sm font-bold text-primary-foreground uppercase">
                <Tag aria-hidden="true" className="size-4" />
                Danh mục
              </h2>
              <div className="flex flex-wrap gap-2 p-4">
                {[...categoryCounts].map(([name, count]) => (
                  <Link
                    className="rounded-full bg-secondary px-3 py-1.5 text-xs text-primary hover:underline dark:text-info"
                    key={name}
                    to={knowledgeCategoryPath(name)}
                  >
                    {name} ({count})
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </aside>
      </div>

      {/* Only once the list says which document this is. */}
      {current ? (
        <section className="mt-8 border-t pt-6">
          <h2 className="mb-4 text-lg font-bold text-primary uppercase dark:text-info">
            Tài liệu liên quan
          </h2>
          {related.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <DocumentLinks documents={related} />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <NoDataIcon className="h-auto w-32" />
              <p className="text-sm text-muted-foreground">
                Chưa có tài liệu nào cùng danh mục.
              </p>
            </div>
          )}
        </section>
      ) : null}
    </div>
  )
}
