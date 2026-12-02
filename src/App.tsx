import { useEffect, useMemo } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, AlertCircle } from 'lucide-react'
import { getBookMeta, getBooks } from './lib/api'

function App() {
  const navigate = useNavigate()
  const { data: books, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['books'],
    queryFn: getBooks,
  })

  const lastReadMap = useMemo(() => {
    const map = new Map<string, number | null>()
    for (const b of books ?? []) {
      const raw = localStorage.getItem(`lastRead:${b.bookId}`)
      const n = raw === null ? NaN : Number(raw)
      map.set(b.bookId, Number.isFinite(n) && n >= 0 ? n : null)
    }
    return map
  }, [books])

  const metaQueries = useQueries({
    queries: (books ?? []).map((b) => ({
      queryKey: ['bookMeta', b.bookId],
      queryFn: () => getBookMeta(b.bookId),
      enabled: lastReadMap.get(b.bookId) !== null && lastReadMap.get(b.bookId) !== undefined,
      staleTime: 60_000,
    })),
  })

  const sortedBooks = useMemo(() => {
    if (!books) return books
    const key = (bookId: string): number => {
      const raw = localStorage.getItem(`lastReadAt:${bookId}`)
      const n = raw === null ? NaN : Number(raw)
      if (Number.isFinite(n)) return n
      const last = localStorage.getItem(`lastRead:${bookId}`)
      return last !== null && Number.isFinite(Number(last)) ? 0 : -1
    }
    return [...books].sort((a, b) => key(b.bookId) - key(a.bookId))
  }, [books])

  useEffect(() => {
    try {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true
      if (!isStandalone) return
      const key = 'pwaRedirectDone'
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
      const raw = localStorage.getItem('lastPage')
      if (!raw) return
      const parsed = JSON.parse(raw) as { type: string; bookId: string; index?: number }
      if (!parsed?.bookId) return
      if (parsed.type === 'chapter') {
        const idx = Number(parsed.index)
        if (!Number.isFinite(idx) || idx < 0) return
        navigate(`/${encodeURIComponent(parsed.bookId)}/${idx}`, { replace: true })
      } else if (parsed.type === 'book') {
        navigate(`/${encodeURIComponent(parsed.bookId)}`, { replace: true })
      }
    } catch {
      // ignore
    }
  }, [navigate])


  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="mb-6 sm:mb-10">
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">老王读书</h1>
        </header>

        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            <span>Loading books…</span>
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

        {sortedBooks && (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {sortedBooks.map((book) => {
              const idx = lastReadMap.get(book.bookId)
              const meta = metaQueries[(books ?? []).findIndex((b) => b.bookId === book.bookId)]?.data
              const chapter = idx != null && meta ? meta.find((c) => c.index === idx) : undefined
              return (
                <li key={book.bookId}>
                  <div className="relative block rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-md sm:p-6">
                    <Link
                      to={`/${encodeURIComponent(book.bookId)}`}
                      className="block"
                    >
                      <h2 className="text-base font-semibold leading-snug sm:text-lg">{book.title}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{book.author}</p>
                      {idx != null && (
                        <p className="mt-2 truncate text-xs text-primary">
                          {chapter?.title ?? `第 ${idx + 1} 章`}
                        </p>
                      )}
                    </Link>
                    {idx != null && (
                      <Link
                        to={`/${encodeURIComponent(book.bookId)}/${idx}`}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        继续阅读
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </main>
  )
}

export default App
