// Ce qui est commun à toutes les pages : l'en-tête, le pied de page, l'appel au serveur.
import { ongletsDe } from './onglets.js';

const MENU = [
  ['/atelier', 'Mes discours'],
  ['/canevas', 'Le canevas'],
  ['/souffleur', "S'entraîner"],
  ['/acheter', 'Acheter'],
];
const MENU_EQUIPE = [
  ['/equipe/', "Vue d'ensemble"],
  ['/equipe/site', 'Site de vente'],
  ['/equipe/relances', 'Relances et consignes'],
  ['/equipe/messages', 'Messages système'],
  ['/equipe/accompagnement', 'Accompagnement'],
  ['/equipe/garde-fous', 'Garde-fous'],
  ['/equipe/signalements', 'Signalements'],
  ['/equipe/journal', 'Journal'],
  ['/equipe/personnes', 'Droits des personnes'],
  ['/equipe/comparaison', 'Deux prénoms'],
  ['/equipe/classement', 'Classement (maquette)'],
];

export const $ = (selecteur, dans = document) => dans.querySelector(selecteur);
export const parametre = (nom) => new URLSearchParams(location.search).get(nom);

export function echapper(texte) {
  return String(texte ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// Appelle le serveur. `corps` : un objet, envoyé en JSON, ou un fichier, envoyé tel quel.
export async function api(chemin, { methode, corps } = {}) {
  const fichier = corps instanceof Blob;
  const reponse = await fetch(chemin, {
    method: methode ?? (corps ? 'POST' : 'GET'),
    headers: corps && !fichier ? { 'Content-Type': 'application/json' } : {},
    body: fichier || !corps ? corps : JSON.stringify(corps),
  });
  if (!reponse.ok) {
    const { erreur } = await reponse.json().catch(() => ({}));
    throw new Error(erreur ?? 'Le serveur ne répond pas.');
  }
  return reponse.headers.get('content-type')?.includes('json') ? reponse.json() : reponse;
}

// Enregistre sur l'ordinateur le fichier que le serveur vient de rendre.
export async function telecharger(reponse) {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(await reponse.blob());
  lien.download = reponse.headers.get('content-disposition')?.match(/filename="?([^";]+)/)?.[1] ?? 'trois-mots';
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
}

// Lance une action depuis un bouton : il s'éteint pendant le travail, et l'erreur s'affiche dans la page.
export async function pendant(bouton, enCours, travail) {
  const erreur = $('#erreur');
  const contenu = bouton.innerHTML;
  if (erreur) erreur.textContent = '';
  bouton.disabled = true;
  bouton.textContent = enCours;
  try {
    return await travail();
  } catch (e) {
    if (erreur) erreur.textContent = e.message;
  } finally {
    bouton.disabled = false;
    bouton.innerHTML = contenu;
  }
}

// L'état de l'application, demandé une seule fois par page.
let etatDemande;
const lireEtat = () => (etatDemande ??= api('/api/etat'));

// À l'heure de Paris, comme les fichiers exportés.
export const dateCourte = (date) => new Date(date).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const dragees = (mots) => `<div class="dragees">${mots.map((m) => `<span class="dragee">${echapper(m)}</span>`).join('')}</div>`;
export const FETES = { mariage: 'Mariage', anniversaire: 'Anniversaire', retraite: 'Départ à la retraite', voeux: 'Vœux' };

// Le discours ouvert (?id=…), avec son titre et ses onglets.
export async function ouvrirDiscours(actif) {
  const id = parametre('id');
  if (!id) { location.replace('/atelier'); return new Promise(() => {}); }
  const [discours, etat] = await Promise.all([api(`/api/discours/${encodeURIComponent(id)}`), lireEtat()]);
  document.title = `Pour ${discours.personne} · Trois Mots`;
  $('#dossier').className = 'dossier';
  $('#dossier').innerHTML = `
    <div>
      <span class="doux">${FETES[discours.fete]} · dit par ${echapper(discours.auteur)}${discours.client ? ` · client : ${echapper(discours.client)}` : ''}</span>
      <h1>Pour ${echapper(discours.personne)}</h1>
    </div>
    ${dragees(discours.mots)}
    <nav class="onglets" aria-label="Étapes du discours">
      ${ongletsDe(etat).map(([page, nom]) => `<a href="/${page}?id=${discours.id}" ${page === actif ? 'aria-current="page"' : ''}>${nom}</a>`).join('')}
    </nav>`;
  return discours;
}

const lien = ([href, nom]) => `<a href="${href}" ${href.replace(/\/$/, '') === location.pathname.replace(/\/$/, '') ? 'aria-current="page"' : ''}>${nom}</a>`;

async function habillage() {
  const equipe = document.body.classList.contains('equipe');
  const etat = await lireEtat();
  document.body.insertAdjacentHTML('afterbegin', `
    <a class="evitement" href="#contenu">Aller au contenu</a>
    <header class="entete"><div>
      <a class="logo" href="/"><img src="/images/logo.svg" alt="">Trois Mots</a>
      <nav class="menu" aria-label="Menu">${equipe ? '<strong>Espace équipe</strong>' : MENU.map(lien).join('')}</nav>
      ${etat.mode === 'simule' ? '<span class="mode">Mode démonstration : réponses enregistrées</span>' : ''}
    </div></header>`);
  document.querySelectorAll('[data-simule]').forEach((note) => { note.hidden = etat.mode !== 'simule'; });
  document.body.insertAdjacentHTML('beforeend', `
    <footer class="pied"><div>
      <a href="/conditions">Conditions</a>
      <a href="/vos-donnees">Vos données</a>
      <a href="/renoncer">Renoncer au contrat ici</a>
      <a href="/ia-et-roles" id="pied-roles" ${etat.rolesPublies ? '' : 'hidden'}>IA et rôles</a>
      <a href="/verifier">Vérifier un contenu</a>
      <a href="/signaler">Signaler un problème</a>
      <a href="/domaine-de-valombrelle">Le widget chez un client</a>
      <a href="/equipe/">Espace équipe</a>
      <span>Entreprise fictive, créée pour une formation Dyma</span>
    </div></footer>`);
  const cote = $('nav.cote');
  if (cote) cote.innerHTML = MENU_EQUIPE.map(lien).join('');
}

if (document.body.dataset.habillage !== 'non') habillage();
