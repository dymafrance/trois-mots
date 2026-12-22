// Retrouver une personne citée, corriger son nom, effacer ce qui parle d'elle.
import { $, api, echapper, pendant } from './commun.js';

let nom = '';

// Le nom cherché, surligné dans la phrase.
function surligner(phrase) {
  const motif = nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return phrase.split(new RegExp(`(?<!\\p{L})(${motif})(?!\\p{L})`, 'giu')).map((m, i) => (i % 2 ? `<mark>${echapper(m)}</mark>` : echapper(m))).join('');
}

function afficher({ citations, fiches }, fait = '') {
  const total = citations.length + fiches.length;
  const discours = [...new Set(citations.map((c) => c.discours).filter(Boolean))];
  $('#resultat').innerHTML = `
    ${fait ? `<p class="avis">${fait}</p>` : ''}
    <h2>${total ? `« ${echapper(nom)} » : ${total} citation${total > 1 ? 's' : ''}` : `Rien sur « ${echapper(nom)} »`}</h2>
    ${fiches.map((f) => `<blockquote class="citation"><small>Liste des invités</small>${surligner(f.nom)}, ${echapper(f.email)}</blockquote>`).join('')}
    ${citations.map((c) => `<blockquote class="citation"><small>${echapper(c.ou)}</small>${surligner(c.phrase)}</blockquote>`).join('')}
    ${total ? `
    <div class="deux" style="margin-top: 26px">
      <form id="corriger" class="carte"><h3>Corriger le nom</h3><div class="champ"><label for="nouveau">Le bon nom</label><input id="nouveau" required minlength="2"></div><button class="bouton second">Corriger partout</button></form>
      <form id="effacer" class="carte"><h3>Effacer la personne</h3><p>Chaque phrase qui la cite est retirée, avec sa fiche d'invité et les messages qu'on lui a envoyés. Le geste est définitif. Si un discours porte son nom, ce nom reste : effacez le discours entier.</p><button class="bouton">Effacer partout</button></form>
    </div>
    ${discours.map((d) => `<p style="margin-top: 18px"><a href="/discours?id=${d}">Ouvrir le discours concerné</a></p>`).join('')}` : ''}`;

  $('#corriger')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nouveau = $('#nouveau').value;
    pendant($('.bouton', e.target), 'Correction…', async () => {
      const resultat = await api('/api/equipe/personnes/corriger', { corps: { nom, nouveau } });
      nom = nouveau;
      afficher(resultat, 'Nom corrigé partout. Une ligne le note au journal, sans le nom.');
    });
  });
  $('#effacer')?.addEventListener('submit', (e) => {
    e.preventDefault();
    pendant($('.bouton', e.target), 'Effacement…', async () => {
      const reste = await api('/api/equipe/personnes/effacer', { corps: { nom } });
      afficher(reste, reste.citations.length
        ? 'Les phrases sont effacées. Le nom reste là où il porte un discours : pour l\'effacer aussi, effacez le discours.'
        : 'C\'est effacé. Relisez le discours : une phrase en moins peut laisser un trou.');
    });
  });
}

$('#recherche').addEventListener('submit', (e) => {
  e.preventDefault();
  pendant($('#chercher'), 'Recherche…', async () => {
    nom = $('#nom').value.trim();
    afficher(await api('/api/equipe/personnes/retrouver', { corps: { nom } }));
  });
});
