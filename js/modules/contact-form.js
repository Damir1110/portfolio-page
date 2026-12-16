// Kontakt: Formular mit Live-Validierung, Übergabe an das E-Mail-Programm,
// E-Mail-Adresse kopieren und digitale Visitenkarte (vCard) herunterladen.
import { CONFIG } from '../config.js';

const MESSAGES = {
  name: { valueMissing: 'Bitte gib deinen Namen ein.', tooShort: 'Der Name muss mindestens 2 Zeichen haben.' },
  email: { valueMissing: 'Bitte gib deine E-Mail-Adresse ein.', typeMismatch: 'Das sieht nicht wie eine gültige E-Mail aus, z. B. name@firma.ch.' },
  topic: { valueMissing: 'Bitte wähle ein Anliegen.' },
  message: { valueMissing: 'Bitte schreib eine Nachricht.', tooShort: 'Die Nachricht braucht mindestens 20 Zeichen.' }
};

/* E-Mail kopieren ------------------------------------------------------------ */
export async function copyEmail() {
  const hint = document.querySelector('[data-copy-mail-hint]');
  try {
    await navigator.clipboard.writeText(CONFIG.contactEmail);
    if (hint) hint.textContent = 'Kopiert';
  } catch {
    if (hint) hint.textContent = 'Kopieren nicht möglich, bitte markieren';
  }
  if (hint) setTimeout(() => { hint.textContent = 'Kopieren'; }, 2200);
}

function initCopyMail() {
  const button = document.querySelector('[data-copy-mail]');
  const text = document.querySelector('[data-copy-mail-text]');
  if (!button || !text) return;
  // Umbruch nur vor dem «@» erlauben, damit die Adresse auf schmalen Screens lesbar bleibt
  const [local, domain] = CONFIG.contactEmail.split('@');
  text.replaceChildren(local, document.createElement('wbr'), `@${domain}`);
  button.setAttribute('aria-label', `E-Mail-Adresse ${CONFIG.contactEmail} kopieren`);
  button.addEventListener('click', copyEmail);
}

/* vCard ---------------------------------------------------------------------- */
/** Erzeugt eine vCard 3.0 im Browser und bietet sie als Download an. */
export function downloadVCard() {
  const { name, title, city, country } = CONFIG.vcard;
  const [first, ...rest] = name.split(' ');
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${rest.join(' ')};${first};;;`,
    `FN:${name}`,
    `TITLE:${title}`,
    `EMAIL;TYPE=INTERNET:${CONFIG.contactEmail}`,
    `ADR;TYPE=HOME:;;;${city};;;${country}`,
    `URL:${location.origin}${location.pathname}`,
    ...CONFIG.social.map(({ url }) => `URL:${url}`),
    'END:VCARD'
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${name.replace(/\s+/g, '-')}.vcf`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* Formular ------------------------------------------------------------------- */
export function initContactForm() {
  initCopyMail();
  document.querySelector('[data-vcard]')?.addEventListener('click', downloadVCard);

  const form = document.querySelector('[data-contact-form]');
  if (!form) return;

  const fields = [...form.querySelectorAll('.form__input')];
  const counter = form.querySelector('[data-counter]');
  const success = form.querySelector('[data-form-success]');
  const message = form.elements.message;

  // Fehler erst nach dem ersten Verlassen des Felds zeigen, danach live
  fields.forEach((field) => {
    field.setAttribute('aria-describedby', `${field.id}-error`);
    field.addEventListener('blur', () => { field.dataset.touched = 'true'; validate(field); });
    field.addEventListener('input', () => { if (field.dataset.touched) validate(field); });
  });

  message.addEventListener('input', () => {
    counter.textContent = `${message.value.length} / ${message.maxLength}`;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const results = fields.map((field) => { field.dataset.touched = 'true'; return validate(field); });
    const firstInvalid = fields[results.indexOf(false)];
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // GitHub Pages hat kein Backend: Das E-Mail-Programm öffnet sich mit der fertigen Nachricht
    const data = Object.fromEntries(new FormData(form));
    const subject = encodeURIComponent(`[Portfolio] ${data.topic} – ${data.name}`);
    const body = encodeURIComponent(`${data.message}\n\n${data.name}\n${data.email}`);
    window.location.href = `mailto:${CONFIG.contactEmail}?subject=${subject}&body=${body}`;

    success.textContent = `Danke, ${data.name}! Dein E-Mail-Programm öffnet sich mit der fertigen Nachricht.`;
    success.classList.remove('is-hidden');
    form.reset();
    counter.textContent = `0 / ${message.maxLength}`;
    fields.forEach((field) => {
      delete field.dataset.touched;
      field.classList.remove('is-valid');
      field.removeAttribute('aria-invalid');
    });
  });
}

function validate(field) {
  const error = document.getElementById(`${field.id}-error`);
  const { validity } = field;
  let text = '';

  if (!validity.valid) {
    const reason = Object.keys(MESSAGES[field.name] ?? {}).find((key) => validity[key]);
    text = MESSAGES[field.name]?.[reason] ?? field.validationMessage;
  }

  error.textContent = text;
  field.setAttribute('aria-invalid', String(Boolean(text)));
  field.classList.toggle('is-valid', !text);
  return !text;
}
