// La liste des discours.
import { $, api, dragees, echapper, dateCourte, FETES } from './commun.js';

const discours = await api('/api/discours');
$('#liste').innerHTML = discours.map((d) => `
  <a class="carte" href="/${d.texte ? 'discours' : 'entretien'}?id=${d.id}">
    <span class="doux">${FETES[d.fete]} · ${dateCourte(d.date)}${d.client ? ` · ${echapper(d.client)}` : ''}</span>
    <h2>Pour ${echapper(d.personne)}</h2>
    ${dragees(d.mots)}
  </a>`).join('');
