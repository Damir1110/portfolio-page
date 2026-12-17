// 404-Seite: gespeichertes Farbschema übernehmen und die gesuchte Adresse anzeigen.
import { initTheme } from './modules/ui.js';

document.documentElement.classList.replace('no-js', 'js');
initTheme();

const path = document.querySelector('[data-missing-path]');
if (path) path.textContent = decodeURIComponent(window.location.pathname);
