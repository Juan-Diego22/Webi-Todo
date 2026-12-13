import { useEffect } from 'react'

const DURATION_MS = 3000

// Confirmación sencilla que se oculta sola.
export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, DURATION_MS)
    return () => clearTimeout(timer)
  }, [message, onDone])

  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-done/40 bg-navy-950 px-4 py-3 text-sm text-white shadow-card"
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 text-done" fill="currentColor">
        <path d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.7-9.3a1 1 0 0 0-1.4-1.4L9 10.6 7.7 9.3a1 1 0 0 0-1.4 1.4l2 2a1 1 0 0 0 1.4 0l4-4Z" />
      </svg>
      {message}
    </div>
  )
}
