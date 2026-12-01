import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import BookPage from './pages/BookPage.tsx'
import ChapterPage from './pages/ChapterPage.tsx'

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
