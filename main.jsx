import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './styles/globals.css'
import { initAuth } from './lib/store'

initAuth()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#161E1A',
            color: '#EDF9F4',
            border: '1px solid rgba(0,217,126,0.2)',
            fontFamily: "'DM Sans', sans-serif",
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#00D97E', secondary: '#080D0B' } },
          error: { iconTheme: { primary: '#ff8080', secondary: '#080D0B' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
