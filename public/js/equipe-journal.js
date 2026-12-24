// Le journal, filtré par période et par fonction, et le même en CSV.
import { $, api, dateCourte, echapper } from './commun.js';

const filtres = $('#filtres');

async function afficher() {
  const demande = new URLSearchParams([...new FormData(filtres)].filter(([, v]) => v));
  const lignes = await api(`/api/equipe/journal?${demande}`);
  $('#csv').href = `/api/equipe/journal.csv?${demande}`;
  $('#total').textContent = `${lignes.length} ligne${lignes.length > 1 ? 's' : ''}`;
  $('#lignes').innerHTML = lignes.map((l) => `<tr><td style="white-space: nowrap">${dateCourte(l.date)}</td><td>${echapper(l.fonction)}</td><td>${echapper(l.action)}</td><td>${echapper(l.detail)}</td></tr>`).join('');
  return lignes;
}
const { moisJournal, derniere } = await api('/api/equipe/durees');
$('#duree').innerHTML = `<strong>On garde chaque ligne ${moisJournal} mois, puis elle s'efface toute seule.</strong> Cette durée est notre choix.${derniere ? ` Dernière purge : ${dateCourte(derniere.date)}, ${derniere.lignes} ligne${derniere.lignes > 1 ? 's' : ''} effacée${derniere.lignes > 1 ? 's' : ''}.` : ''}`;

const toutes = await afficher();
$('#fonction').insertAdjacentHTML('beforeend', [...new Set(toutes.map((l) => l.fonction))].sort().map((f) => `<option>${echapper(f)}</option>`).join(''));
filtres.addEventListener('change', afficher);
