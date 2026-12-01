import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { getBookMeta, getSegment, getBooks } from '../lib/api'

function ChapterPage() {
  const { bookId, index } = useParams<{ bookId: string; index: string }>()
  const chapterIndex = Number(index)

  const { data: books } = useQuery({ queryKey: ['books'], queryFn: getBooks })
  const book = books?.find((b) => b.bookId === bookId)

  const { data: chaptersMeta } = useQuery({
    queryKey: ['bookMeta', bookId],
    queryFn: () => getBookMeta(bookId!),
    enabled: !!bookId,
  })

  const { data: segment, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['segment', bookId, Math.floor(chapterIndex / 50) * 50],
    queryFn: () => getSegment(bookId!, chapterIndex),
    enabled: !!bookId && !Number.isNaN(chapterIndex),
  })

  const chapter = segment?.[chapterIndex % 50]
  const chapterTitle = chaptersMeta?.[chapterIndex]?.title ?? chapter?.title

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <Link
          to={`/${encodeURIComponent(bookId!)}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to chapters
        </Link>

        <header className="mt-4 mb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {chapterTitle ?? 'Loading…'}
          </h1>
          {book && (
            <p className="mt-1 text-sm text-muted-foreground">
              {book.title} · {book.author}
            </p>
          )}
        </header>

        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            <span>Loading chapter…</span>
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <AlertCircle className="size-7 text-destructive" />
            <p className="max-w-xs text-sm text-muted-foreground">{(error as Error).message}</p>
            <button
              onClick={() => refetch()}
              className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted"
            >
              Try again
            </button>
          </div>
        )}

        {chapter && (
          <article className="whitespace-pre-wrap rounded-xl border border-border bg-card p-5 text-base leading-relaxed sm:p-8 sm:text-lg">
            {chapter.content}
          </article>
        )}
      </div>
    </main>
  )
}

export default ChapterPage
