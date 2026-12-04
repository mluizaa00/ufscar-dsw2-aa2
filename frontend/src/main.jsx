import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// createRoot (React 18+) liga a renderização concorrente e o batching automático dos setState
createRoot(document.getElementById('root')).render(
  // StrictMode só age em dev: renderiza duas vezes e monta/desmonta/remonta os efeitos para expor efeitos sem cleanup
  <StrictMode>
    <App />
  </StrictMode>,
)
