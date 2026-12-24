// Les réglages de reglages/accompagnement.json : les choix s'enregistrent d'un clic, les textes avec leur bouton.
import { $, api, echapper } from './commun.js';
import { editer } from './editeur.js';

function afficher({ accompagnement }) {
  $('#reglages').innerHTML = accompagnement.filter((r) => r.choix).map((r) => `
    <fieldset class="carte" data-id="${r.id}">
      <legend class="lecteur-seul">${echapper(r.titre)}</legend>
      <h2 aria-hidden="true">${echapper(r.titre)}</h2>
      <div class="choix">${r.choix.map((c) => `<label><input type="radio" name="${r.id}" value="${echapper(c)}" ${c === r.texte ? 'checked' : ''}>${echapper(c)}</label>`).join('')}</div>
    </fieldset>`).join('');
  $('#textes').replaceChildren(...accompagnement.filter((r) => !r.choix).map((r) => {
    const bloc = document.createElement('div');
    editer(bloc, r, afficher);
    return bloc;
  }));
}
$('#reglages').addEventListener('change', async (e) => {
  try {
    await api(`/api/equipe/reglages/${e.target.name}`, { methode: 'PUT', corps: { texte: e.target.value } });
  } catch (erreur) {
    $('#erreur').textContent = erreur.message;
  }
});
afficher(await api('/api/equipe/reglages'));

const aides = await api('/api/equipe/aides');
const enMois = (mois) => new Date(`${mois}-15T12:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
$('#aides').textContent = aides.map(({ mois, nombre }) => `${enMois(mois)} : ${nombre}`).join(' · ') || 'Aucun pour le moment.';
