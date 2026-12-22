// Vérifier un contenu : ce fichier porte-t-il une fiche signée, et a-t-il changé depuis ?
import { $, api, echapper } from './commun.js';

const ISSUES = {
  intacte: { titre: 'Fiche intacte', couleur: 'vert', sens: "Le fichier n'a pas changé depuis sa signature." },
  invalide: { titre: 'Fiche invalide', couleur: 'rose', sens: 'Une fiche est présente, mais le fichier a changé depuis : ne vous y fiez pas.' },
  absente: { titre: 'Aucune fiche', couleur: '', sens: "Cela ne prouve pas l'absence d'IA : une fiche se perd avec une capture d'écran, ou un simple réenregistrement." },
};
const SOURCES = {
  trainedAlgorithmicMedia: 'Généré par une IA',
  compositeSynthetic: 'Mélange, avec au moins un élément généré par une IA',
};

function signataire({ signataire, reconnu }) {
  if (!signataire) return 'Aucun';
  return `${echapper(signataire)}, ${reconnu ? 'signataire reconnu' : 'signataire non reconnu'}`;
}

const origine = (source) => (source ? echapper(SOURCES[source] ?? source) : 'Non renseignée');

$('#fichier').addEventListener('change', async (e) => {
  const [fichier] = e.target.files;
  $('#erreur').textContent = '';
  $('#resultat').hidden = true;
  if (!fichier) return;
  try {
    const lu = await api('/api/verifier', { corps: fichier });
    const issue = ISSUES[lu.fiche];
    $('#resultat').innerHTML = `
      <h2><span class="puce ${issue.couleur}">${issue.titre}</span></h2>
      <p>${issue.sens}</p>
      <table><tbody>
        <tr><th>Fichier</th><td>${echapper(fichier.name)} (${lu.format})</td></tr>
        <tr><th>Fiche C2PA, signée par</th><td>${signataire(lu)}</td></tr>
        <tr><th>Fiche C2PA, origine</th><td>${origine(lu.origine)}</td></tr>
        <tr><th>Champ IPTC, origine</th><td>${origine(lu.sourceNumerique)}</td></tr>
      </tbody></table>`;
    $('#resultat').hidden = false;
  } catch (erreur) {
    $('#erreur').textContent = erreur.message;
  }
});
