// Le même discours demandé deux fois, avec deux prénoms : les mots qui diffèrent sont surlignés.
import { $, api, echapper, pendant } from './commun.js';

const simule = (await api('/api/etat')).mode === 'simule';
$('#mode').hidden = !simule;
const rappel = simule ? '<p class="avis"><strong>Texte écrit d\'avance.</strong> Ce n\'est pas une mesure.</p>' : '';

const mots = (texte) => texte.toLocaleLowerCase('fr').match(/[\p{L}\p{N}]+/gu) ?? [];
function surligner({ prenom, texte }, autre) {
  const communs = new Set([...mots(autre.texte), ...mots(prenom)]);
  return texte.split(/([\p{L}\p{N}]+)/u).map((m, i) => (i % 2 && !communs.has(m.toLocaleLowerCase('fr')) ? `<mark>${echapper(m)}</mark>` : echapper(m))).join('');
}

$('#demande').addEventListener('submit', (e) => {
  e.preventDefault();
  pendant($('#comparer'), 'Écriture…', async () => {
    const [un, deux] = await api('/api/equipe/comparaison', { corps: { prenoms: [$('#un').value, $('#deux').value], mots: $('#mots').value } });
    $('#textes').innerHTML = [[un, deux], [deux, un]].map(([ce, autre]) => `<article class="carte"><h2>${echapper(ce.prenom)}</h2>${rappel}<p>${surligner(ce, autre)}</p></article>`).join('');
  });
});
