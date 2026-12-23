// Les étapes d'un discours. Le diaporama n'y figure que si l'équipe l'a ouvert (DIAPORAMA_OUVERT, dans .env).
export const ongletsDe = ({ diaporamaOuvert }) => [
  ['entretien', 'Entretien'],
  ['discours', 'Discours'],
  ...(diaporamaOuvert ? [['diaporama', 'Diaporama']] : []),
  ['invites', 'Invités'],
];
