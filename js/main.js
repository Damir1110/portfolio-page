// Einstiegspunkt: initialisiert alle Module.
import { initTheme, initNavigation, initScrollProgress, initStats, initFooter } from './modules/ui.js';

document.documentElement.classList.replace('no-js', 'js');

initTheme();
initNavigation();
initScrollProgress();
initStats();
initFooter();
