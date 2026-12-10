import { useEffect, useState } from 'react'
import { apiFetch } from './api/client'

function App() {
  // null = checking, true = connected, false = unreachable
  const [apiOk, setApiOk] = useState(null)

  useEffect(() => {
    let cancelled = false

    apiFetch('/health')
      .then((data) => {
        if (!cancelled) setApiOk(data?.status === 'ok')
      })
      .catch(() => {
        if (!cancelled) setApiOk(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const indicator = {
    null: { dot: 'bg-gray-400', text: 'Checking API…' },
    true: { dot: 'bg-green-500', text: 'API connected' },
    false: { dot: 'bg-red-500', text: 'API unreachable' },
  }[String(apiOk)]

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
        <h1 className="text-xl font-semibold">App Tracker</h1>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className={`inline-block h-2.5 w-2.5 rounded-full ${indicator.dot}`} />
          <span>{indicator.text}</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-12">
        <p className="text-gray-500">
          Your application tracker will appear here.
        </p>
      </main>
    </div>
  )
}

export default App
