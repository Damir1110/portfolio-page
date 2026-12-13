// Einstiegspunkt: initialisiert alle Module.
import { initTheme, initNavigation, initFooter } from './modules/ui.js';

document.documentElement.classList.replace('no-js', 'js');

initTheme();
initNavigation();
initFooter();
