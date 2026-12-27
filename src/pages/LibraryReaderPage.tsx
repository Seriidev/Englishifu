import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import GutenbergReader from '../components/study/library/GutenbergReader'
import ReaderHeader from '../components/study/library/ReaderHeader'
import ReaderWordLookup from '../components/study/library/ReaderWordLookup'
import type { LibraryItem } from '../types/studyContent'
import { fetchLibraryBooks } from '../utils/libraryApi'
import { notifyStudentXpChanged } from '../utils/studentXp'

export default function LibraryReaderPage() {
  const { bookId } = useParams()
  const location = useLocation()
  const backTo = location.pathname.startsWith('/tutor')
    ? '/tutor/library'
    : '/study/library'

  if (bookId?.startsWith('gutenberg-')) {
    return <GutenbergReader bookId={bookId} backTo={backTo} />
  }

  return <PdfLibraryReader bookId={bookId} backTo={backTo} />
}

function PdfLibraryReader({
  bookId,
  backTo,
}: {
  bookId: string | undefined
  backTo: string
}) {
  const [book, setBook] = useState<LibraryItem | null>(null)
  const [missing, setMissing] = useState(false)
  const [viewerUrl, setViewerUrl] = useState('')
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    if (!bookId) return
    let cancelled = false
    void fetchLibraryBooks().then((books) => {
      if (cancelled) return
      const found = books.find((item) => item.id === bookId) ?? null
      setBook(found)
      setMissing(!found)
    })
    return () => {
      cancelled = true
    }
  }, [bookId])

  useEffect(() => {
    if (!bookId || missing) return
    let cancelled = false
    let objectUrl = ''

    void (async () => {
      try {
        const res = await fetch(`/api/library-pdf/${bookId}`, {
          credentials: 'include',
        })
        if (!res.ok) throw new Error('Failed to load PDF')
        const blob = await res.blob()
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        // Hide Chrome/Edge PDF toolbar (download / print icons).
        setViewerUrl(`${objectUrl}#toolbar=0&navpanes=0`)
        setLoadError(false)
        notifyStudentXpChanged()
      } catch {
        if (!cancelled) {
          setLoadError(true)
          setViewerUrl('')
        }
      }
    })()

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [bookId, missing])

  useEffect(() => {
    const blockShortcuts = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if ((event.ctrlKey || event.metaKey) && (key === 's' || key === 'p')) {
        event.preventDefault()
      }
    }
    window.addEventListener('keydown', blockShortcuts)
    return () => window.removeEventListener('keydown', blockShortcuts)
  }, [])

  return (
    <section className="flex min-h-0 flex-col gap-4">
      <ReaderHeader
        backTo={backTo}
        title={book?.title ?? (missing ? 'Book not found' : 'Opening book…')}
        author={book?.author}
      />

      {missing && !book ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
          This book is not in the library.
        </p>
      ) : loadError ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
          Could not open this book. Please sign in and try again.
        </p>
      ) : (
        <div
          className="reader-paper keep-white relative overflow-hidden rounded-2xl border border-slate-200 bg-white"
          onContextMenu={(event) => event.preventDefault()}
        >
          {viewerUrl ? (
            <iframe
              title={book?.title || 'Book'}
              data-reader-frame
              src={viewerUrl}
              className="h-[calc(100svh-11rem)] w-full bg-white"
              style={{ colorScheme: 'light' }}
            />
          ) : (
            <div className="flex h-[calc(100svh-11rem)] items-center justify-center text-sm text-slate-500">
              Loading book…
            </div>
          )}
        </div>
      )}
      {viewerUrl ? <ReaderWordLookup /> : null}
    </section>
  )
}
