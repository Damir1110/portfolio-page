// Kontakt: Formular mit Live-Validierung und Übergabe an das E-Mail-Programm.
import { CONFIG } from '../config.js';

const MESSAGES = {
  name: { valueMissing: 'Bitte gib deinen Namen ein.', tooShort: 'Der Name muss mindestens 2 Zeichen haben.' },
  email: { valueMissing: 'Bitte gib deine E-Mail-Adresse ein.', typeMismatch: 'Das sieht nicht wie eine gültige E-Mail aus, z. B. name@firma.ch.' },
  topic: { valueMissing: 'Bitte wähle ein Anliegen.' },
  message: { valueMissing: 'Bitte schreib eine Nachricht.', tooShort: 'Die Nachricht braucht mindestens 20 Zeichen.' }
};

/* Formular ------------------------------------------------------------------- */
export function initContactForm() {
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
