import { lazy, StrictMode, Suspense, useCallback, useState } from 'react'
import { createRoot } from 'react-dom/client'
import CinematicIntro from './components/CinematicIntro.jsx'
import './styles.css'

const App = lazy(() => import('./App.jsx'))

function hasSeenIntro() {
  try {
    return sessionStorage.getItem('aarogya-intro-seen') === '1'
  } catch {
    return false
  }
}

function Root() {
  const [introActive, setIntroActive] = useState(() => !hasSeenIntro())
  const [mountApp, setMountApp] = useState(() => hasSeenIntro())

  const handleBuffered = useCallback(() => {
    // Pre-warm App chunk only after intro video is buffered
    import('./App.jsx').catch(() => {})
  }, [])

  const handlePreloadApp = useCallback(() => {
    // Mount App behind the intro video so 3D Anatomy Explorer is ready before crossfade
    setMountApp(true)
  }, [])

  const handleDone = useCallback(() => {
    setIntroActive(false)
    setMountApp(true)
  }, [])

  return (
    <>
      {mountApp && (
        <Suspense fallback={<div style={{ height: '100vh', background: 'var(--bg, #f5f0e6)' }} />}>
          <App />
        </Suspense>
      )}
      {introActive && (
        <CinematicIntro
          onBuffered={handleBuffered}
          onPreloadApp={handlePreloadApp}
          onDone={handleDone}
        />
      )}
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)

// Offline cache + install (see the service worker emitted in vite.config.js). Production only,
// so the dev server always serves fresh code.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
