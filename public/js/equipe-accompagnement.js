// Les réglages de reglages/accompagnement.json : une carte par réglage, enregistrée dès qu'on choisit.
import { $, api, echapper } from './commun.js';

function afficher({ accompagnement }) {
  $('#reglages').innerHTML = accompagnement.map((r) => `
    <fieldset class="carte" data-id="${r.id}">
      <legend class="lecteur-seul">${echapper(r.titre)}</legend>
      <h2 aria-hidden="true">${echapper(r.titre)}</h2>
      <div class="choix">${r.choix.map((c) => `<label><input type="radio" name="${r.id}" value="${echapper(c)}" ${c === r.texte ? 'checked' : ''}>${echapper(c)}</label>`).join('')}</div>
    </fieldset>`).join('');
}
$('#reglages').addEventListener('change', async (e) => {
  try {
    await api(`/api/equipe/reglages/${e.target.name}`, { methode: 'PUT', corps: { texte: e.target.value } });
  } catch (erreur) {
    $('#erreur').textContent = erreur.message;
  }
});
afficher(await api('/api/equipe/reglages'));
