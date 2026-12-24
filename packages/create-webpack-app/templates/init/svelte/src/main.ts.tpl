import { mount } from 'svelte';
import App from './App.svelte';

import "./styles/global.<%= styleExtension %>";


const app = mount(App, {
  target: document.getElementById('app') as HTMLElement,
});

export default app;

<% if (workboxWebpackPlugin) { %>
// The service worker is generated only by the production build
if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js');
  });
}
<% } %>
