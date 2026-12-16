// Einstiegspunkt: initialisiert alle Module.
import { initTheme, initNavigation, initScrollProgress, initStats, initFooter } from './modules/ui.js';
import { initKineticType } from './modules/kinetic-type.js';
import { initHeroNetwork } from './modules/hero-network.js';
import { initCommandPalette } from './modules/command-palette.js';
import { initMasterRecord } from './modules/master-record.js';
import { initExperience } from './modules/experience.js';
import { initSkills } from './modules/skills-chart.js';
import { initProjects } from './modules/projects.js';
import { initGithub } from './modules/github-view.js';
import { initContactForm } from './modules/contact-form.js';

document.documentElement.classList.replace('no-js', 'js');

initTheme();
initNavigation();
initScrollProgress();
initKineticType();
initStats();
initFooter();
initContactForm();
initCommandPalette();
initMasterRecord();

// Datengetriebene Bereiche laden parallel; ein Fehler bremst die anderen nicht aus.
Promise.allSettled([initExperience(), initSkills(), initProjects()]);
initGithub();

// Schriften abwarten, damit das Canvas die Begriffe in der richtigen Schrift zeichnet
document.fonts.ready.then(initHeroNetwork);
