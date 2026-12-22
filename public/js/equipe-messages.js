import { $, api } from './commun.js';
import { boutons, editer } from './editeur.js';

let { messages } = await api('/api/equipe/reglages');
let choisi = messages[0].id;

function afficher(reglages) {
  if (reglages) ({ messages } = reglages);
  $('#messages').innerHTML = boutons(messages, choisi);
  editer($('#editeur'), messages.find((m) => m.id === choisi), afficher);
}
$('#messages').addEventListener('click', (e) => {
  const bouton = e.target.closest('button');
  if (!bouton) return;
  choisi = bouton.dataset.id;
  afficher();
});
afficher();
