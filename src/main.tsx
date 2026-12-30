import { createRoot } from 'react-dom/client'
import { App } from './App'
import { laad } from './opslag'
import { startStemcontrole } from './spraak'
import './stijl.css'

void laad()
startStemcontrole()
createRoot(document.getElementById('app')!).render(<App />)
