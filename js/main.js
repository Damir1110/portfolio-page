// Einstiegspunkt: initialisiert alle Module.
import { initTheme, initNavigation, initScrollProgress, initStats, initFooter } from './modules/ui.js';
import { initKineticType } from './modules/kinetic-type.js';
import { initHeroNetwork } from './modules/hero-network.js';
import { initCommandPalette } from './modules/command-palette.js';
import { initMasterRecord } from './modules/master-record.js';

document.documentElement.classList.replace('no-js', 'js');

initTheme();
initNavigation();
initScrollProgress();
initKineticType();
initStats();
initFooter();
initCommandPalette();
initMasterRecord();

// Schriften abwarten, damit das Canvas die Begriffe in der richtigen Schrift zeichnet
document.fonts.ready.then(initHeroNetwork);
