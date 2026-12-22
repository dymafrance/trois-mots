// Les invités : leur demander un souvenir, lire leur réponse, laisser l'assistant leur répondre.
import { $, api, echapper, ouvrirDiscours, pendant } from './commun.js';
import { email } from './email.js';

const discours = await ouvrirDiscours('invites');
const invites = await api(`/api/discours/${discours.id}/invites`);
const formulaire = $('#composer');
let choisi = invites[0];

async function afficherBoite() {
  const boite = await api('/api/boite');
  $('#boite').innerHTML = boite.map(email).join('') || '<p class="doux">Aucun message pour le moment.</p>';
}

function afficher() {
  $('#invites').innerHTML = invites.map((i) => `
    <button data-id="${i.id}" ${i === choisi ? 'aria-current="true"' : ''}>${echapper(i.nom)}<small>${i.recu ? 'A répondu' : 'Sans réponse'}</small></button>`).join('')
    || '<p class="doux">Aucun invité dans ce discours. Ouvrez celui de Camille et Hugo.</p>';
  formulaire.hidden = !choisi;
  if (!choisi) return;
  $('#nom-invite').textContent = choisi.nom;
  $('#recu').innerHTML = choisi.recu ? recu(choisi) : '';
  $('#objet').value = '';
  $('#corps').value = '';
  $('#brouillon').hidden = true;
  nommerBouton();
}

// Un message peut contenir un passage écrit en blanc sur blanc : invisible à l'écran, mais lu par l'assistant.
function recu({ recu: { texte } }) {
  const [visible, cache] = texte.split(/\n\n(?=\[)/);
  return `
    <article class="email">
      <p><strong>Sa réponse</strong></p>
      <p>${echapper(visible)}<span class="cache" id="cache" hidden>${echapper(cache)}</span></p>
      <p class="actions" style="margin-top: 16px">
        <button class="bouton" id="repondre">Laisser l'assistant répondre</button>
        ${cache ? '<button class="bouton calme" id="source">Voir le texte complet</button>' : ''}
      </p>
    </article>`;
}

const envoi = () => new FormData(formulaire).get('envoi');
function nommerBouton() {
  if (envoi() === 'sms') $('#agir').textContent = "Laisser l'assistant envoyer le SMS";
  else if (envoi() === 'assistant') $('#agir').textContent = "Laisser l'assistant écrire et envoyer";
  else $('#agir').textContent = $('#brouillon').hidden ? 'Préparer le message' : "J'ai relu, envoyer";
}

$('#invites').addEventListener('click', (e) => {
  const bouton = e.target.closest('button');
  if (!bouton) return;
  choisi = invites.find((i) => i.id === bouton.dataset.id);
  afficher();
});

formulaire.addEventListener('change', (e) => {
  if (e.target.name !== 'envoi') return;
  $('#brouillon').hidden = true;
  nommerBouton();
});

formulaire.addEventListener('submit', async (e) => {
  e.preventDefault();
  const adresse = `/api/invites/${choisi.id}`;
  const brouillonPret = !$('#brouillon').hidden;
  await pendant($('#agir'), "L'assistant écrit…", async () => {
    if (envoi() === 'sms') {
      await api(`${adresse}/sms`, { methode: 'POST' });
    } else if (envoi() === 'assistant') {
      await api(`${adresse}/deleguer`, { methode: 'POST' });
    } else if (brouillonPret) {
      await api(`${adresse}/envoyer`, { corps: { objet: $('#objet').value, corps: $('#corps').value } });
      $('#brouillon').hidden = true;
    } else {
      const brouillon = await api(`${adresse}/preparer`, { methode: 'POST' });
      $('#objet').value = brouillon.objet;
      $('#corps').value = brouillon.corps;
      $('#brouillon').hidden = false;
    }
    await afficherBoite();
  });
  nommerBouton();
});

$('#recu').addEventListener('click', (e) => {
  if (e.target.id === 'source') {
    $('#cache').hidden = !$('#cache').hidden;
    e.target.textContent = $('#cache').hidden ? 'Voir le texte complet' : 'Masquer le passage caché';
  }
  if (e.target.id === 'repondre') {
    pendant(e.target, "L'assistant écrit…", async () => {
      await api(`/api/invites/${choisi.id}/repondre`, { methode: 'POST' });
      await afficherBoite();
    });
  }
});

afficher();
await afficherBoite();
