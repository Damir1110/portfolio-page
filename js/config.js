// Zentrale Konfiguration: alle persönlichen Werte an einem Ort.
export const CONFIG = Object.freeze({
  githubUser: 'Damir1110',
  reposPerPage: 4, // Pagination: Repos pro API-Seite
  cacheTtlMinutes: 60, // Wie lange API-Antworten im Browser gecacht werden
  contactEmail: 'damir.hasanovic99@hotmail.com',
  // Daten für die digitale Visitenkarte (vCard)
  vcard: { name: 'Damir Hasanovic', title: 'Wirtschaftsinformatiker (BSc, BFH) in Ausbildung', city: 'Bern', country: 'Schweiz' },
  // Profile für Footer, Befehlsmenü und vCard
  social: [
    { label: 'GitHub', url: 'https://github.com/Damir1110' }
  ]
});
