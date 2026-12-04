import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { GameProvider } from './state/game'
import './index.css'

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <HashRouter>
    <GameProvider>
      <App />
    </GameProvider>
  </HashRouter>,
)
