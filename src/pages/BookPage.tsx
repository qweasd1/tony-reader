import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { getBookMeta, getBooks } from '../lib/api'

function BookPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const { data: books } = useQuery({ queryKey: ['books'], queryFn: getBooks })
  const book = books?.find((b) => b.bookId === bookId)

  const { data: chapters, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bookMeta', bookId],
    queryFn: () => getBookMeta(bookId!),
    enabled: !!bookId,
  })

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back
        </Link>

        <header className="mt-4 mb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {book?.title ?? bookId}
          </h1>
          {book?.author && <p className="mt-1 text-sm text-muted-foreground">{book.author}</p>}
        </header>

        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            <span>Loading chapters…</span>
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

        {chapters && (
          <ol className="max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-card divide-y divide-border">
            {chapters.map((ch) => (
              <li key={ch.index}>
                <Link
                  to={`/${encodeURIComponent(bookId!)}/${ch.index}`}
                  className="block px-4 py-3 text-sm hover:bg-muted sm:px-5 sm:text-base"
                >
                  {ch.title}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  )
}

export default BookPage
