// Le premier jet : relire, changer, écouter, exporter.
import { $, api, echapper, ouvrirDiscours, pendant, telecharger } from './commun.js';

const discours = await ouvrirDiscours('discours');
const adresse = `/api/discours/${discours.id}`;
const champ = $('#texte');
let version = discours.version;
let mention = null;
let enregistre = discours.texte;
let attente;

champ.value = discours.texte;
champ.placeholder = 'Pas encore de texte : passez par l\'entretien, puis demandez le premier jet.';
$('#repeter').href = `/souffleur?id=${discours.id}`;
compter();
montrerRelecture(discours);

function compter() {
  const mots = champ.value.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  const secondes = Math.round((mots / 130) * 60);
  $('#mots').textContent = mots;
  $('#duree').textContent = secondes < 60 ? `${secondes} s` : `${Math.floor(secondes / 60)} min ${String(secondes % 60).padStart(2, '0')}`;
  $('#duree-lecture').textContent = $('#duree').textContent;
}

// Pour un client professionnel : la mention du texte, ou le nom de la personne qui l'assume.
function montrerRelecture(d) {
  mention = d.mention;
  $('#relecture').hidden = !mention;
  $('#mention').innerHTML = d.validation ? `<strong>${echapper(mention)}</strong><br>Version ${d.validation.version}, figée.` : `À l'export :<br><strong>« ${echapper(mention)} »</strong>`;
  $('#valider').hidden = Boolean(d.validation);
  $('#rouvrir').hidden = !d.validation;
  champ.readOnly = Boolean(d.validation);
}

async function enregistrer() {
  clearTimeout(attente);
  // Rien de changé ici : on n'écrase pas ce qu'un autre onglet a pu écrire.
  if (champ.value !== enregistre) {
    montrerRelecture(await api(`${adresse}/texte`, { methode: 'PUT', corps: { texte: champ.value } }));
    enregistre = champ.value;
  }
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

$('#cartes').addEventListener('click', (e) => pendant(e.currentTarget, 'Mise en page…', async () => {
  await enregistrer();
  await telecharger(await api(`${adresse}/cartes`));
}));

$('#copier').addEventListener('click', (e) => pendant(e.currentTarget, 'Copie…', async () => {
  await navigator.clipboard.writeText([mention, champ.value].filter(Boolean).join('\n\n'));
  $('#etat').textContent = 'Texte copié.';
}));

$('#reecrire').addEventListener('click', (e) => pendant(e.currentTarget, "L'assistant écrit…", async () => {
  clearTimeout(attente);
  const nouveau = await api(`${adresse}/premier-jet`, { methode: 'POST' });
  champ.value = nouveau.texte;
  enregistre = nouveau.texte;
  version = nouveau.version;
  montrerRelecture(nouveau);
  compter();
  $('#etat').textContent = `Version ${version}, enregistrée.`;
}));

// --- La relecture d'un texte que le client va publier ---

const signature = $('#signature');
$('#valider').addEventListener('click', (e) => pendant(e.currentTarget, 'Un instant…', async () => {
  await enregistrer();
  signature.reset();
  signature.contact.value = discours.adresse ?? '';
  $('#validation').showModal();
}));
$('#annuler').addEventListener('click', () => $('#validation').close());
signature.addEventListener('submit', (e) => {
  e.preventDefault();
  const reponses = new FormData(signature);
  $('#validation').close();
  pendant($('#valider'), 'Un instant…', async () => {
    montrerRelecture(await api(`${adresse}/validation`, { corps: { ...Object.fromEntries(reponses), texte: champ.value, verifie: reponses.getAll('verifie') } }));
  });
});
$('#rouvrir').addEventListener('click', (e) => pendant(e.currentTarget, 'Un instant…', async () => {
  montrerRelecture(await api(`${adresse}/validation`, { methode: 'DELETE' }));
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
