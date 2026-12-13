import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SoundProvider } from "./components/SoundContext.jsx";
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SoundProvider>
        <App />
      </SoundProvider>
    </BrowserRouter>
  </StrictMode>,
)
