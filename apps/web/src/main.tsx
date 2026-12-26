import { createRoot } from 'react-dom/client';
import Acesso from './Acesso';
import { TemaProvider } from './Tema';
import './styles.css';
createRoot(document.getElementById('root')!).render(<TemaProvider><Acesso /></TemaProvider>);
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => { /* Falha de cache não interfere no cálculo local. */ }); });
}
