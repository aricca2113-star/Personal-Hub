import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './gaya.css'

// Minta browser tidak menghapus data saat memori perangkat penuh.
navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
