import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Без StrictMode: его двойной mount ломает Framer Motion whileInView+once
// (IntersectionObserver срабатывает на выброшенном первом mount, и настоящий
// mount уже не анимируется). Для лендинга с анимациями это не нужно.
createRoot(document.getElementById('root')!).render(<App />)
