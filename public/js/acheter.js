// Le parcours d'achat, une maquette : trois étapes, au clavier et au lecteur d'écran.
// Une seule chose est gardée : l'accord pour recevoir nos messages, si la case est cochée.
import { $, api } from './commun.js';

const ecrans = ['#etape-1', '#etape-2', '#etape-3', '#fin'].map((s) => $(s));
let etape = 0;

function aller(nouvelle, deplacerLeFocus = true) {
  etape = nouvelle;
  ecrans.forEach((ecran, i) => { ecran.hidden = i !== etape; });
  document.querySelectorAll('#etapes li').forEach((li, i) => li.toggleAttribute('aria-current', i === etape));
  document.querySelector('#etapes li[aria-current]')?.setAttribute('aria-current', 'step');
  // Le titre de l'étape reçoit le focus : le lecteur d'écran l'annonce.
  if (deplacerLeFocus) $('h2', ecrans[etape]).focus();
}

function verifier(champ, message) {
  const valide = champ.checkValidity();
  champ.setAttribute('aria-invalid', String(!valide));
  $(`#erreur-${champ.id}`).textContent = valide ? '' : message;
  return valide;
}

ecrans.slice(0, 3).forEach((formulaire) => formulaire.addEventListener('submit', (e) => {
  e.preventDefault();
  if (etape === 1) {
    const nomValide = verifier($('#nom'), 'Écrivez votre nom.');
    const courrielValide = verifier($('#courriel'), 'Écrivez une adresse complète, par exemple prenom@example.com.');
    if (!nomValide || !courrielValide) return (nomValide ? $('#courriel') : $('#nom')).focus();
    if ($('#accord').checked) api('/api/accords', { corps: { courriel: $('#courriel').value } });
    $('#resume').textContent = `${$('[name=formule]:checked').value}, pour ${$('#nom').value}. Reçu à ${$('#courriel').value}.`;
  }
  aller(etape + 1);
}));
document.querySelectorAll('[data-retour]').forEach((b) => b.addEventListener('click', () => aller(etape - 1)));

aller(0, false);
