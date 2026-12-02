// CSS must be imported in dependency order:
// 1. tokens (vars)  2. themes (semantic colours)  3. global reset
// 4. ui components  5. layout  6. pages  7. studio  8. motion overlay

import './styles/tokens.css'
import './styles/themes.css'
import './styles/global.css'
import './styles/ui.css'
import './styles/layout.css'
import './styles/pages.css'
import './styles/studio.css'
import './styles/motion.css'
import './styles/motion-pages.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
