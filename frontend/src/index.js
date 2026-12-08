// First, so the policy is in place before any other code runs.
import './trustedTypes';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import '@fontsource-variable/ibm-plex-sans/wght.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import './styles/index.css';

import App from './App';
import { markTier } from './tier';

// Before the first paint, so the glass already knows how much this machine can draw.
markTier();

// Load and error do not bubble, but they can be caught on the way down: one listener marks every image when it settles.
const settled = (e) => { if (e.target instanceof HTMLImageElement) e.target.dataset.loaded = ''; };
document.addEventListener('load', settled, true);
document.addEventListener('error', settled, true);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
