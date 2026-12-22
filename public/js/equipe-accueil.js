import { $, api, dateCourte, echapper } from './commun.js';

const [discours, signalements, journal, boite] = await Promise.all(
  ['/api/discours', '/api/equipe/signalements', '/api/equipe/journal', '/api/boite'].map((a) => api(a)),
);
const ouverts = signalements.filter((s) => s.etape !== 'corrigé').length;
$('#tuiles').innerHTML = [
  [discours.length, 'discours', '/atelier'],
  [ouverts, ouverts > 1 ? 'signalements ouverts' : 'signalement ouvert', '/equipe/signalements'],
  [boite.length, "messages dans la boîte d'envoi simulée", '/equipe/relances'],
].map(([n, nom, href]) => `<a class="carte" href="${href}" style="color: inherit; text-decoration: none"><span class="prix">${n}</span><br>${nom}</a>`).join('');
$('#lignes').innerHTML = journal.slice(0, 6).map((l) => `<tr><td>${dateCourte(l.date)}</td><td>${echapper(l.fonction)}</td><td>${echapper(l.action)}</td><td>${echapper(l.detail)}</td></tr>`).join('');
