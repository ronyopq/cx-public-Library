import '@fontsource/noto-serif-bengali/400.css'
import '@fontsource/noto-serif-bengali/500.css'
import '@fontsource/noto-serif-bengali/600.css'
import '@fontsource/noto-serif-bengali/700.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App'
import { AppErrorBoundary } from './components/app/AppErrorBoundary'
import { AuthProvider } from './providers/AuthProvider'

const queryClient = new QueryClient()

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </AppErrorBoundary>
  </StrictMode>,
)
