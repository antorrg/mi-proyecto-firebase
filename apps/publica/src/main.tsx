import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@mi-app/shared-styles/index.css'
import { GlobalToaster } from '@mi-app/components'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GlobalToaster/>
    <App />
  </StrictMode>
)
