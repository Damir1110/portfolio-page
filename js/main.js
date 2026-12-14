// Einstiegspunkt: initialisiert alle Module.
import { initTheme, initNavigation, initScrollProgress, initStats, initFooter } from './modules/ui.js';
import { initHeroNetwork } from './modules/hero-network.js';

document.documentElement.classList.replace('no-js', 'js');

initTheme();
initNavigation();
initScrollProgress();
initStats();
initFooter();

// Schriften abwarten, damit das Canvas die Begriffe in der richtigen Schrift zeichnet
document.fonts.ready.then(initHeroNetwork);
