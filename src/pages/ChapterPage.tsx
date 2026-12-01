import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueries } from '@tanstack/react-query'
import { Loader2, AlertCircle, AArrowUp, AArrowDown, Moon, Sun } from 'lucide-react'
import { getBookMeta, getSegment } from '../lib/api'

const SEGMENT = 50
const MIN_FONT = 14
const MAX_FONT = 28
const STEP = 2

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
  const [fontSize, setFontSize] = useState(() => {
    const saved = Number(localStorage.getItem('fontSize'))
    return saved >= MIN_FONT && saved <= MAX_FONT ? saved : 18
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === '1')

  useEffect(() => {
    localStorage.setItem('fontSize', String(fontSize))
  }, [fontSize])

  useEffect(() => {
    localStorage.setItem('darkMode', darkMode ? '1' : '0')
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault()
        setMenuOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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
    <main
      className="h-dvh bg-background text-foreground"
      onClick={() => setMenuOpen((v) => !v)}
    >
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col px-4 pt-6 sm:px-6 sm:pt-8">
        {isError && (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <AlertCircle className="size-7 text-destructive" />
            <p className="max-w-xs text-sm text-muted-foreground">{error?.message}</p>
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto pb-24 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {chapters.map((ch) => (
            <article
              key={ch.index}
              id={`chapter-${ch.index}`}
              className="mb-8 leading-loose last:mb-0"
              style={{ fontSize: `${fontSize}px` }}
            >
              <h2 className="mb-6 text-center font-semibold tracking-wide" style={{ fontSize: `${fontSize + 4}px` }}>{ch.title}</h2>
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

      <div
        className={`fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 backdrop-blur transition-transform duration-300 ${menuOpen ? 'translate-y-0' : 'translate-y-full'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex w-full max-w-3xl items-center justify-center gap-4 px-4 py-3">
          <button
            aria-label="Decrease font size"
            onClick={() => setFontSize((s) => Math.max(MIN_FONT, s - STEP))}
            disabled={fontSize <= MIN_FONT}
            className="rounded-lg border border-border p-2 hover:bg-muted disabled:opacity-40"
          >
            <AArrowDown className="size-5" />
          </button>
          <button
            aria-label="Increase font size"
            onClick={() => setFontSize((s) => Math.min(MAX_FONT, s + STEP))}
            disabled={fontSize >= MAX_FONT}
            className="rounded-lg border border-border p-2 hover:bg-muted disabled:opacity-40"
          >
            <AArrowUp className="size-5" />
          </button>
          <button
            aria-label="Toggle dark mode"
            onClick={() => setDarkMode((v) => !v)}
            className="rounded-lg border border-border p-2 hover:bg-muted"
          >
            {darkMode ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
        </div>
      </div>
    </main>
  )
}

export default ChapterPage
