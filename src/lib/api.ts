const BASE_URL = 'https://raw.githubusercontent.com/qweasd1/tony-reader/master/data'

export interface Book {
  title: string
  bookId: string
  author: string
}

export interface Meta {
  books: Book[]
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}/${path}`)
  if (!res.ok) {
    throw new Error(`Failed to fetch ${path}: ${res.status} ${res.statusText}`)
  }
  return res.json() as Promise<T>
}

export async function getBooks(): Promise<Book[]> {
  const meta = await fetchJson<Meta>('meta.json')
  return meta.books
}

export interface ChapterMeta {
  index: number
  title: string
}

export async function getBookMeta(bookId: string): Promise<ChapterMeta[]> {
  return fetchJson<ChapterMeta[]>(`books/${encodeURIComponent(bookId)}/book_meta.json`)
}

export interface Chapter {
  title: string
  content: string
}

export async function getSegment(bookId: string, index: number): Promise<Chapter[]> {
  const start = Math.floor(index / 50) * 50
  return fetchJson<Chapter[]>(`books/${encodeURIComponent(bookId)}/${start}.json`)
}
