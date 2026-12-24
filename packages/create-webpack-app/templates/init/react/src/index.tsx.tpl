import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import "./styles/global.<%= styleExtension %>";

const container = document.getElementById('root') as HTMLElement;
const root = createRoot(container);
root.render(<App />);
<% if (workboxWebpackPlugin) { %>
// The service worker is generated only by the production build
if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js');
  });
}
<% } %>
