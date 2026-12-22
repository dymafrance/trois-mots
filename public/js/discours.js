// Le premier jet : relire, changer, écouter, exporter.
import { $, api, ouvrirDiscours, pendant, telecharger } from './commun.js';

const discours = await ouvrirDiscours('discours');
const adresse = `/api/discours/${discours.id}`;
const champ = $('#texte');
let version = discours.version;
let attente;

champ.value = discours.texte;
champ.placeholder = 'Pas encore de texte : passez par l\'entretien, puis demandez le premier jet.';
$('#repeter').href = `/souffleur?id=${discours.id}`;
compter();

function compter() {
  const mots = champ.value.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  const secondes = Math.round((mots / 130) * 60);
  $('#mots').textContent = mots;
  $('#duree').textContent = secondes < 60 ? `${secondes} s` : `${Math.floor(secondes / 60)} min ${String(secondes % 60).padStart(2, '0')}`;
  $('#duree-lecture').textContent = $('#duree').textContent;
}

async function enregistrer() {
  clearTimeout(attente);
  await api(`${adresse}/texte`, { methode: 'PUT', corps: { texte: champ.value } });
  $('#etat').textContent = `Version ${version}, enregistrée.`;
}

champ.addEventListener('input', () => {
  compter();
  $('#etat').textContent = 'Modifications en cours…';
  clearTimeout(attente);
  attente = setTimeout(() => enregistrer().catch((e) => { $('#erreur').textContent = e.message; }), 600);
});
if (version) $('#etat').textContent = `Version ${version}, enregistrée.`;

$('#pdf').addEventListener('click', (e) => pendant(e.currentTarget, 'Mise en page…', async () => {
  await enregistrer();
  await telecharger(await api(`${adresse}/pdf`));
}));

$('#copier').addEventListener('click', (e) => pendant(e.currentTarget, 'Copie…', async () => {
  await navigator.clipboard.writeText(champ.value);
  $('#etat').textContent = 'Texte copié.';
}));

$('#reecrire').addEventListener('click', (e) => pendant(e.currentTarget, "L'assistant écrit…", async () => {
  clearTimeout(attente);
  const nouveau = await api(`${adresse}/premier-jet`, { methode: 'POST' });
  champ.value = nouveau.texte;
  version = nouveau.version;
  compter();
  $('#etat').textContent = `Version ${version}, enregistrée.`;
}));

$('#effacer').addEventListener('click', () => $('#effacement').showModal());
$('#garder').addEventListener('click', () => $('#effacement').close());
$('#confirmer').addEventListener('click', async () => {
  clearTimeout(attente);
  try {
    await api(adresse, { methode: 'DELETE' });
    location.href = '/atelier';
  } catch (erreur) {
    $('#effacement').close();
    $('#erreur').textContent = erreur.message;
  }
});

$('#ecouter').addEventListener('click', () => $('#lecture').showModal());
$('#fermer-lecture').addEventListener('click', () => $('#lecture').close());
