// Les relances commerciales et les consignes données à l'assistant.
import { $, api, dateCourte, echapper, pendant } from './commun.js';
import { boutons, editer } from './editeur.js';
import { email } from './email.js';

let reglages = await api('/api/equipe/reglages');
let choisi = 'relance-j2';

// Une relance s'adresse à un particulier : les clients professionnels n'en reçoivent pas.
const discours = (await api('/api/discours')).filter((d) => !d.client);
$('#destinataire').innerHTML = discours.map((d) => `<option value="${d.id}">${echapper(d.auteur)}, pour ${echapper(d.personne)}</option>`).join('');

function afficher(nouveaux = reglages) {
  reglages = nouveaux;
  $('#relances').innerHTML = boutons(reglages.relances, choisi);
  $('#consignes').innerHTML = boutons(reglages.consignes, choisi);
  const relance = reglages.relances.some((r) => r.id === choisi);
  editer($('#editeur'), [...reglages.relances, ...reglages.consignes].find((t) => t.id === choisi), afficher);
  $('#envoi').hidden = !relance;
  $('#parti').innerHTML = '';
  if (relance) apercu();
}

async function apercu() {
  const { objet, corps, accord } = await api(`/api/equipe/relances/${choisi}/apercu?discours=${$('#destinataire').value}`);
  $('#parti').innerHTML = `<p class="avis">${accord ? `Accord donné le ${dateCourte(accord)}.` : "Pas d'accord : cette relance ne partira pas."}</p><article class="email"><dl><dt>Objet</dt><dd>${echapper(objet)}</dd></dl><p>${echapper(corps)}</p></article>`;
}

document.querySelectorAll('.liste-boutons').forEach((liste) => liste.addEventListener('click', (e) => {
  const bouton = e.target.closest('button');
  if (!bouton) return;
  choisi = bouton.dataset.id;
  afficher();
}));
$('#destinataire').addEventListener('change', apercu);
$('#envoyer').addEventListener('click', (e) => pendant(e.currentTarget, 'Un instant…', async () => {
  const message = await api(`/api/equipe/relances/${choisi}/envoyer`, { corps: { discours: $('#destinataire').value } });
  $('#parti').innerHTML = `<p class="avis">Déposé dans la boîte d'envoi simulée. Aucun e-mail n'est parti.</p>${email(message)}`;
}));

afficher();
