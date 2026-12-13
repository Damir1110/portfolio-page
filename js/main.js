// Einstiegspunkt: initialisiert alle Module.
import { initTheme, initFooter } from './modules/ui.js';

document.documentElement.classList.replace('no-js', 'js');

initTheme();
initFooter();
