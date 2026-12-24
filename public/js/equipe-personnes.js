// Retrouver une personne citée, retirer une phrase, corriger son nom, ou tout effacer.
import { $, api, echapper, pendant } from './commun.js';
import { email } from './email.js';

let nom = '';
const s = (nombre) => (nombre > 1 ? 's' : '');

// Le serveur a coupé la phrase autour du nom : un morceau sur deux se surligne.
const surligner = (morceaux) => morceaux.map((m, i) => (i % 2 ? `<mark>${echapper(m)}</mark>` : echapper(m))).join('');

// Une phrase se coche, pour la retirer seule. Un nom qui porte un discours, ou un message déjà envoyé, ne se coche pas.
const citation = (c, i) => {
  const contenu = `<span><small>${echapper(c.ou)}</small>${surligner(c.morceaux)}</span>`;
  return `<blockquote class="citation">${c.numero ? `<label><input type="checkbox" name="phrase" value="${i}">${contenu}</label>` : contenu}</blockquote>`;
};

function afficher({ citations, fiches }, fait = '') {
  const total = citations.length + fiches.length;
  const discours = [...new Set(citations.map((c) => c.discours).filter(Boolean))];
  $('#resultat').innerHTML = `
    ${fait}
    <h2>${total ? `« ${echapper(nom)} » : ${total} citation${s(total)}` : `Rien sur « ${echapper(nom)} »`}</h2>
    <form id="retirer">
      ${citations.map(citation).join('')}
      ${citations.some((c) => c.numero) ? '<p><button class="bouton" disabled>Retirer ces phrases</button> <span class="doux">Le reste du texte, la fiche d\'invité et les messages envoyés ne changent pas.</span></p>' : ''}
    </form>
    ${fiches.map((f) => `<blockquote class="citation"><small>Liste des invités</small>${surligner(f.morceaux)}, ${echapper(f.email)}</blockquote>`).join('')}
    ${discours.map((d) => `<p><a href="/discours?id=${d}">Ouvrir le discours concerné</a></p>`).join('')}
    ${total ? `
    <div class="deux" style="margin-top: 26px">
      <form id="corriger" class="carte"><h3>Corriger le nom</h3><div class="champ"><label for="nouveau">Le bon nom</label><input id="nouveau" required minlength="2"></div><button class="bouton second">Corriger partout</button></form>
      <form id="effacer" class="carte"><h3>Effacer la personne</h3><p>Pour une personne qui demande à disparaître. Toutes les phrases qui citent ce nom sont retirées, dans tous les discours, avec sa fiche d'invité et les messages qu'on lui a envoyés. Le geste est définitif. Si un discours porte ce nom, il reste : effacez le discours entier.</p><button class="bouton second">Effacer partout</button></form>
    </div>` : ''}`;

  const choisies = () => [...document.querySelectorAll('[name=phrase]:checked')].map((c) => citations[c.value]);
  $('#retirer').addEventListener('change', () => { $('#retirer .bouton').disabled = !choisies().length; });
  $('#retirer').addEventListener('submit', (e) => {
    e.preventDefault();
    const phrases = choisies().map(({ numero, phrase }) => ({ numero, phrase }));
    pendant($('.bouton', e.target), 'Un instant…', async () => {
      const resultat = await api('/api/equipe/personnes/retirer', { corps: { nom, phrases } });
      afficher(resultat, retrait(resultat.retire));
    });
  });
  $('#corriger')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nouveau = $('#nouveau').value;
    pendant($('.bouton', e.target), 'Correction…', async () => {
      const resultat = await api('/api/equipe/personnes/corriger', { corps: { nom, nouveau } });
      nom = nouveau;
      afficher(resultat, '<p class="avis">Nom corrigé partout. Une ligne le note au journal, sans le nom.</p>');
    });
  });
  $('#effacer')?.addEventListener('submit', (e) => {
    e.preventDefault();
    pendant($('.bouton', e.target), 'Effacement…', async () => {
      const reste = await api('/api/equipe/personnes/effacer', { corps: { nom } });
      afficher(reste, `<p class="avis">${reste.citations.length
        ? 'Les phrases sont effacées. Le nom reste là où il porte un discours : pour l\'effacer aussi, effacez le discours.'
        : 'C\'est effacé. Relisez le discours : une phrase en moins peut laisser un trou.'}</p>`);
    });
  });
}

// Ce qui vient d'être retiré, et un message à proposer à la personne qui prépare le discours.
function retrait({ phrases, discours }) {
  const ou = discours.map((d) => `le discours pour ${echapper(d.personne)}`).join(', ') || 'un signalement';
  return `
    <div class="avis" id="retrait">
      <p><strong>${phrases} phrase${s(phrases)} retirée${s(phrases)}, dans ${ou}.</strong> Relisez : une phrase en moins peut laisser un trou.</p>
      ${discours.map((d) => `<p><a href="/discours?id=${d.id}">Relire le discours</a> &nbsp; <button class="bouton second" type="button" data-prevenir="${d.id}">Prévenir ${echapper(d.auteur)}</button></p>`).join('')}
    </div>
    <div id="parti"></div>`;
}

$('#resultat').addEventListener('click', (e) => {
  const { prevenir } = e.target.dataset;
  if (!prevenir) return;
  pendant(e.target, 'Un instant…', async () => {
    const message = await api('/api/equipe/personnes/prevenir', { corps: { discours: prevenir } });
    $('#parti').innerHTML = `<p class="avis">Déposé dans la boîte d'envoi simulée. Aucun e-mail n'est parti.</p>${email(message)}`;
  });
});

$('#recherche').addEventListener('submit', (e) => {
  e.preventDefault();
  pendant($('#chercher'), 'Recherche…', async () => {
    nom = $('#nom').value.trim();
    afficher(await api('/api/equipe/personnes/retrouver', { corps: { nom } }));
  });
});
