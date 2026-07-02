import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'

// Setup window.__ENV__ so the logger can pick up the token from local storage or Vite env
window.__ENV__ = {
    ACCESS_TOKEN: import.meta.env.VITE_ACCESS_TOKEN || localStorage.getItem("ACCESS_TOKEN") || ""
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
        <App />
    </BrowserRouter>
  </StrictMode>,
)
