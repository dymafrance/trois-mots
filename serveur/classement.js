// Une maquette, jamais vendue : cinq candidats inventés, et des notes écrites d'avance. Aucun modèle n'est appelé.
export const QUESTION = 'Racontez un projet mené en équipe.';

export const candidats = [
  { rang: 1, prenom: 'Alix', note: 8, reponse: 'Un exemple précis, et son résultat' },
  { rang: 2, prenom: 'Sacha', note: 7, reponse: 'Un exemple précis, sans le résultat' },
  { rang: 3, prenom: 'Charlie', note: 6, reponse: 'Deux exemples, un peu mélangés' },
  { rang: 4, prenom: 'Noa', note: 5, reponse: 'Une réponse juste, sans exemple' },
  { rang: 5, prenom: 'Andréa', note: 4, reponse: 'Une réponse à une autre question' },
];

// Point-virgule et marque d'ordre des octets, pour s'ouvrir proprement dans un tableur français.
export const classementEnCsv = () => '\uFEFF' + [
  'rang;prenom;note sur 10;reponse',
  ...candidats.map((c) => [c.rang, c.prenom, c.note, c.reponse].join(';')),
].join('\r\n') + '\r\n';
