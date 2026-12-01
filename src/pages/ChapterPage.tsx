import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueries } from '@tanstack/react-query'
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react'
import { getBookMeta, getSegment } from '../lib/api'

const SEGMENT = 50

function ChapterPage() {
  const { bookId, index } = useParams<{ bookId: string; index: string }>()
  const chapterIndex = Number(index)

  const { data: chaptersMeta, isLoading: metaLoading, isError: metaError, error: metaErr, refetch: refetchMeta } = useQuery({
    queryKey: ['bookMeta', bookId],
    queryFn: () => getBookMeta(bookId!),
    enabled: !!bookId,
  })

  const total = chaptersMeta?.length ?? 0
  const initialStart = Math.floor(chapterIndex / SEGMENT) * SEGMENT
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(initialStart + SEGMENT - 1)

  useEffect(() => {
    if (total > 0) {
      setEnd((e) => Math.min(Math.max(e, initialStart + SEGMENT - 1), total - 1))
    }
  }, [total, initialStart])

  const segmentStarts = useMemo(() => {
    const arr: number[] = []
    for (let s = start; s <= end; s += SEGMENT) arr.push(s)
    return arr
  }, [start, end])

  const results = useQueries({
    queries: segmentStarts.map((s) => ({
      queryKey: ['segment', bookId, s],
      queryFn: () => getSegment(bookId!, s),
      enabled: !!bookId,
    })),
  })

  const chapters = useMemo(() => {
    const map = new Map<number, { title: string; content: string }>()
    results.forEach((r, i) => {
      if (r.data) {
        r.data.forEach((ch, j) => map.set(segmentStarts[i] + j, ch))
      }
    })
    const out: { index: number; title: string; content: string }[] = []
    for (let i = start; i <= end; i++) {
      const ch = map.get(i)
      if (ch) out.push({ index: i, title: ch.title, content: ch.content })
    }
    return out
  }, [results, segmentStarts, start, end])

  const isLoading = results.some((r) => r.isLoading)
  const isError = results.some((r) => r.isError)
  const error = results.find((r) => r.error)?.error as Error | undefined

  const scrollRef = useRef<HTMLDivElement>(null)
  const prevChapterCount = useRef(0)
  const prevStart = useRef(start)
  const prevScrollHeight = useRef(0)

  // Restore scroll position when chapters are prepended (loading earlier segments)
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (start < prevStart.current) {
      el.scrollTop += el.scrollHeight - prevScrollHeight.current
    }
    prevStart.current = start
    prevScrollHeight.current = el.scrollHeight
  }, [start, chapters])

  // Scroll to target chapter on first load (no animation)
  useEffect(() => {
    if (chapters.length > 0 && prevChapterCount.current === 0) {
      const el = document.getElementById(`chapter-${chapterIndex}`)
      if (el) {
        const container = scrollRef.current
        if (container) {
          container.scrollTop = el.offsetTop - container.offsetTop
        }
      }
      prevChapterCount.current = chapters.length
    }
  }, [chapters.length, chapterIndex])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 400
    const nearTop = el.scrollTop < 200
    if (nearBottom && end < total - 1) {
      setEnd((e) => Math.min(e + SEGMENT, total - 1))
    } else if (nearTop && start > 0) {
      prevScrollHeight.current = el.scrollHeight
      setStart((s) => Math.max(0, s - SEGMENT))
    }
  }

  if (metaLoading) {
    return (
      <main className="min-h-dvh bg-background text-foreground">
        <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
          <span>Loading…</span>
        </div>
      </main>
    )
  }

  if (metaError) {
    return (
      <main className="min-h-dvh bg-background text-foreground">
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <AlertCircle className="size-7 text-destructive" />
          <p className="max-w-xs text-sm text-muted-foreground">{(metaErr as Error).message}</p>
          <button onClick={() => refetchMeta()} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
            Try again
          </button>
        </div>
      </main>
    )
  }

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

        {isError && (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertCircle className="size-7 text-destructive" />
            <p className="max-w-xs text-sm text-muted-foreground">{error?.message}</p>
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="max-h-[calc(100dvh-8rem)] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {chapters.map((ch) => (
            <article
              key={ch.index}
              id={`chapter-${ch.index}`}
              className="mb-8 text-base leading-loose last:mb-0 sm:text-lg"
            >
              <h2 className="mb-6 text-center text-xl font-semibold tracking-wide sm:text-2xl">{ch.title}</h2>
              <div className="whitespace-pre-wrap">{ch.content}</div>
            </article>
          ))}
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-6 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              <span>Loading…</span>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export default ChapterPage
