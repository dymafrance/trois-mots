// Un signalement : reçu, pris en charge, corrigé.
import { $, api, dateCourte, echapper, pendant } from './commun.js';

const COULEURS = { reçu: 'rose', 'pris en charge': 'jaune', corrigé: 'vert' };
const EQUIPE = ['Capucine', 'Idriss', 'Maëlle', 'Théo'];
let signalements = await api('/api/equipe/signalements');
let choisi = signalements[0]?.id;

const puce = (etape) => `<span class="puce ${COULEURS[etape]}">${etape}</span>`;

function afficher() {
  $('#liste').innerHTML = signalements.map((s) => `
    <button data-id="${s.id}" ${s.id === choisi ? 'aria-current="true"' : ''}>N° ${s.numero} · ${echapper(s.sujet)} ${puce(s.etape)}<small>${dateCourte(s.date)}</small></button>`).join('');
  const s = signalements.find((x) => x.id === choisi);
  $('#detail').innerHTML = `
    <article class="carte">
      <h2>Signalement n° ${s.numero}</h2>
      <p>${puce(s.etape)} <span class="doux">${echapper(s.sujet)}, ${dateCourte(s.date)}${s.email ? `, réponse à ${echapper(s.email)}` : ''}</span></p>
      <blockquote class="citation">${echapper(s.description)}</blockquote>
      ${s.suivi.map((e) => `<p><strong>${dateCourte(e.date)}</strong> · ${echapper(e.etape)} par ${echapper(e.qui)}${e.note ? `<br>${echapper(e.note)}` : ''}</p>`).join('')}
      ${s.etape === 'corrigé' ? '' : `
      <form>
        <div class="champ"><label for="qui">Qui s'en occupe ?</label><select id="qui">${EQUIPE.map((q) => `<option>${q}</option>`).join('')}</select></div>
        ${s.etape === 'reçu' ? '' : '<div class="champ"><label for="note">Ce qui a été corrigé</label><textarea id="note" rows="3"></textarea></div>'}
        <button class="bouton">${s.etape === 'reçu' ? 'Prendre en charge' : "C'est corrigé"}</button>
        <p id="erreur" class="message-erreur" role="alert"></p>
      </form>`}
    </article>`;
  $('form', $('#detail'))?.addEventListener('submit', (e) => {
    e.preventDefault();
    pendant($('.bouton', e.target), 'Un instant…', async () => {
      await api(`/api/equipe/signalements/${s.id}`, {
        corps: { etape: s.etape === 'reçu' ? 'pris en charge' : 'corrigé', qui: $('#qui').value, note: $('#note')?.value },
      });
      signalements = await api('/api/equipe/signalements');
      afficher();
    });
  });
}
$('#liste').addEventListener('click', (e) => {
  const bouton = e.target.closest('button');
  if (!bouton) return;
  choisi = bouton.dataset.id;
  afficher();
});
if (choisi) afficher();
