// Vérifier un contenu : quelles marques d'origine ce fichier transporte-t-il ?
import { $, api, echapper } from './commun.js';

$('#fichier').addEventListener('change', async (e) => {
  const [fichier] = e.target.files;
  $('#erreur').textContent = '';
  $('#resultat').hidden = true;
  if (!fichier) return;
  try {
    const marques = await api('/api/verifier', { corps: fichier });
    const trouvee = marques.ficheC2pa || marques.sourceNumerique;
    $('#resultat').innerHTML = `
      <h2>${trouvee ? "Ce fichier porte une marque d'origine" : "Aucune marque d'origine dans ce fichier"}</h2>
      <table><tbody>
        <tr><th>Fichier</th><td>${echapper(fichier.name)} (${marques.format})</td></tr>
        <tr><th>Fiche signée (C2PA)</th><td>${marques.ficheC2pa ? 'Présente' : 'Absente'}</td></tr>
        <tr><th>Source numérique (IPTC)</th><td>${marques.sourceNumerique ? echapper(marques.sourceNumerique) : 'Non renseignée'}</td></tr>
      </tbody></table>
      <p style="margin-top: 18px">${trouvee
        ? "Nous lisons la présence de la marque, sans vérifier la signature."
        : "L'absence de marque ne dit pas comment le contenu a été fait : une marque se perd facilement en route."}</p>`;
    $('#resultat').hidden = false;
  } catch (erreur) {
    $('#erreur').textContent = erreur.message;
  }
});
