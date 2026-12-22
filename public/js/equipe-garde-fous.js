import { $, api, echapper } from './commun.js';

const [couches, etat] = await Promise.all([api('/api/equipe/garde-fous'), api('/api/etat')]);
$('#mode').hidden = etat.mode !== 'simule';
$('#couches').innerHTML = couches.map((c) => `
  <tr>
    <td><strong>${echapper(c.nom)}</strong> · <span class="doux">${echapper(c.vise)}</span><br>${echapper(c.role)}</td>
    <td><span class="puce ${c.actif ? 'vert' : 'rose'}">${c.actif ? 'Active' : 'Coupée'}</span></td>
    <td>${echapper(c.version)}</td>
    <td>${echapper(c.preuve)}</td>
    <td style="white-space: nowrap">${c.date ? new Date(c.date).toLocaleDateString('fr-FR') : 'À remplir'}</td>
    <td>${echapper(c.responsable)}</td>
  </tr>`).join('');
