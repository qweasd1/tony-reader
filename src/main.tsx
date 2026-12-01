import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import BookPage from './pages/BookPage.tsx'
import ChapterPage from './pages/ChapterPage.tsx'

// Restore SPA route from 404.html redirect
const params = new URLSearchParams(window.location.search)
const p = params.get('p')
if (p) {
  const s = params.get('s')
  const h = params.get('h')
  const newUrl = '/tony-reader/' + p + (s ? decodeURIComponent(s) : '') + (h ? decodeURIComponent(h) : '')
  window.history.replaceState(null, '', newUrl)
}

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename="/tony-reader/">
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/:bookId" element={<BookPage />} />
          <Route path="/:bookId/:index" element={<ChapterPage />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
