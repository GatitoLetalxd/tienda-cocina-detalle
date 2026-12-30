import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadConditionalPolyfills } from './lib/polyfills';
import './styles/theme.css';
import App from './App';

loadConditionalPolyfills();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
