// Le canevas : un texte à trous. Aucun appel à un modèle, chaque mot tapé prend la place de son trou.
import { $, api, FETES, pendant, telecharger } from './commun.js';

const MODELES = {
  mariage: `Chers amis, chère famille,

J'ai rencontré {la mariée ou le marié} {où et quand}. Ce jour-là, j'ai tout de suite remarqué {un détail}.

Puis {l'autre moitié du couple} est entré dans nos vies, et depuis, {ce qui a changé}.

S'il fallait garder un seul souvenir, ce serait {un souvenir}.

Je vous souhaite {un vœu}. Levons nos verres !`,
  anniversaire: `Bonsoir à tous,

Nous fêtons ce soir les {âge} ans de {prénom}. Je connais {son surnom} depuis {combien de temps}.

Ce que je préfère, c'est {une qualité}. La preuve : {un souvenir}.

Pour l'année qui vient, je te souhaite {un vœu}. Joyeux anniversaire !`,
  retraite: `Chers collègues,

Après {nombre d'années} dans la maison, {prénom} nous quitte. Au premier jour, il y avait {un détail d'époque}.

Nous garderons {une habitude}, et surtout {un souvenir}.

Maintenant, place à {un projet}. Bonne route, et merci !`,
};

let choisi = 'mariage';

$('#modeles').innerHTML = Object.keys(MODELES).map((cle) => `
  <label class="actions" style="font-weight: 400; margin: 0"><input type="radio" name="modele" value="${cle}" ${cle === choisi ? 'checked' : ''}>${FETES[cle]}</label>`).join('');

function afficher() {
  $('#trous').innerHTML = MODELES[choisi]
    .replace(/\{(.+?)\}/g, (_, trou) => `<input aria-label="${trou}" placeholder="${trou}">`)
    .split('\n\n').map((p) => `<p>${p}</p>`).join('');
}

// Le texte fini : un trou laissé vide reste entre crochets.
function texte() {
  const valeurs = [...document.querySelectorAll('#trous input')].map((c) => c.value.trim() || `[${c.placeholder}]`);
  return MODELES[choisi].replace(/\{.+?\}/g, () => valeurs.shift());
}

$('#modeles').addEventListener('change', (e) => { choisi = e.target.value; afficher(); });
$('#pdf').addEventListener('click', (e) => pendant(e.currentTarget, 'Mise en page…', async () => {
  await telecharger(await api('/api/canevas/pdf', { corps: { titre: FETES[choisi], texte: texte() } }));
}));
$('#copier').addEventListener('click', (e) => pendant(e.currentTarget, 'Copie…', async () => {
  await navigator.clipboard.writeText(texte());
  $('#etat').textContent = 'Texte copié.';
}));

afficher();
