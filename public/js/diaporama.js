// Le diaporama : créer une image, ajouter une photo, monter le tout, exporter.
import { $, api, echapper, ouvrirDiscours, pendant, telecharger } from './commun.js';

const discours = await ouvrirDiscours('diaporama');
const adresse = `/api/discours/${discours.id}`;
const { diapos } = discours;
let ici = 0;
const ETIQUETTE = 'Image générée par IA';

const provenance = (d) => (d.source === 'fournie' ? 'Photo fournie' : `Image créée, style ${d.style === 'dessin' ? 'dessin' : 'réaliste'}`);
const alt = (d) => d.description || d.legende || 'Photo fournie';

function afficher() {
  const d = diapos[ici];
  $('#gestes').hidden = !d;
  $('#pellicule').innerHTML = diapos.map((x, i) => `
    <button data-rang="${i}" ${i === ici ? 'aria-current="true"' : ''} aria-label="Image ${i + 1} : ${echapper(alt(x))}">
      <img class="${x.eclaircie ? 'eclaircie' : ''}" src="${x.image}" alt="">
    </button>`).join('');
  if (!d) {
    $('#vue').innerHTML = '<div class="carte"><h2>Le diaporama est vide</h2><p>Décrivez une première image, ou ajoutez une photo à vous.</p></div>';
    return;
  }
  $('#vue').innerHTML = `
    <div class="vue">
      <div class="cadre"><img class="${d.eclaircie ? 'eclaircie' : ''}" src="${d.image}" alt="${echapper(alt(d))}">${d.etiquette ? `<span class="etiquette">${ETIQUETTE}</span>` : ''}</div>
      <input id="legende" aria-label="Légende" maxlength="90" placeholder="Une légende" value="${echapper(d.legende)}">
    </div>
    <p class="doux petit" style="margin: 8px 0 0">${provenance(d)}${d.description ? ` · « ${echapper(d.description)} »` : ''}</p>`;
  $('#lumiere').hidden = d.source !== 'fournie';
  $('#eclaircir').checked = d.eclaircie;
  $('#etiquette').hidden = d.source !== 'generee';
  $('#etiqueter').checked = Boolean(d.etiquette);
  $('#legende').addEventListener('change', (e) => changer(d, { legende: e.target.value }));
}

async function changer(diapo, changements) {
  Object.assign(diapo, await api(`${adresse}/diapos/${diapo.id}`, { methode: 'PATCH', corps: changements }));
  afficher();
}

function montrerNouvelle(diapo) {
  diapos.push(diapo);
  ici = diapos.length - 1;
  afficher();
}

$('#pellicule').addEventListener('click', (e) => {
  const bouton = e.target.closest('button');
  if (!bouton) return;
  ici = Number(bouton.dataset.rang);
  afficher();
});
$('#generer').addEventListener('submit', (e) => {
  e.preventDefault();
  const style = new FormData(e.target).get('style');
  pendant($('#bouton-generer'), 'Création…', async () => {
    montrerNouvelle(await api(`${adresse}/images`, { corps: { description: $('#description').value, style } }));
    $('#description').value = '';
  });
});
$('#photo').addEventListener('change', async (e) => {
  const [fichier] = e.target.files;
  $('#erreur').textContent = '';
  try {
    if (fichier) montrerNouvelle(await api(`${adresse}/photos`, { corps: fichier }));
  } catch (erreur) {
    $('#erreur').textContent = erreur.message;
  }
  e.target.value = '';
});
$('#eclaircir').addEventListener('change', (e) => changer(diapos[ici], { eclaircie: e.target.checked }));
$('#etiqueter').addEventListener('change', (e) => changer(diapos[ici], { etiquette: e.target.checked }));
$('#retirer').addEventListener('click', (e) => pendant(e.currentTarget, 'Un instant…', async () => {
  await api(`${adresse}/diapos/${diapos[ici].id}`, { methode: 'DELETE' });
  diapos.splice(ici, 1);
  ici = Math.max(0, ici - 1);
  afficher();
}));

// --- L'export : le navigateur compose l'image, le serveur la rend en fichier ---

async function dessiner(ctx, diapo, x, y, largeur, hauteur) {
  const image = new Image();
  image.src = diapo.image;
  await image.decode();
  const bande = Math.round(hauteur * 0.11);
  const cadre = hauteur - bande;
  const echelle = Math.max(largeur / image.naturalWidth, cadre / image.naturalHeight);
  const [l, h] = [largeur / echelle, cadre / echelle];
  ctx.filter = diapo.eclaircie ? 'brightness(1.45)' : 'none';
  ctx.drawImage(image, (image.naturalWidth - l) / 2, (image.naturalHeight - h) / 2, l, h, x, y, largeur, cadre);
  ctx.filter = 'none';
  ctx.fillStyle = '#35203a';
  ctx.font = `${Math.round(bande * 0.42)}px "Young Serif"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(diapo.legende, x + largeur / 2, y + cadre + bande / 2, largeur - 40);
  if (diapo.etiquette) etiqueter(ctx, x, y + cadre, bande * 0.3);
}

// L'étiquette fait partie de l'image : elle reste après une capture d'écran.
function etiqueter(ctx, gauche, bas, taille) {
  ctx.font = `700 ${Math.round(taille)}px "Atkinson"`;
  ctx.textAlign = 'left';
  const [l, h] = [ctx.measureText(ETIQUETTE).width + taille * 1.4, taille * 1.9];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(gauche + taille / 2, bas - h - taille / 2, l, h);
  ctx.fillStyle = '#35203a';
  ctx.fillText(ETIQUETTE, gauche + taille * 1.2, bas - h / 2 - taille / 2);
}

async function composer(choisies) {
  const toile = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1920, 1080);
  await Promise.all([document.fonts.load('40px "Young Serif"'), document.fonts.load('700 40px "Atkinson"')]);
  const colonnes = Math.ceil(Math.sqrt(choisies.length));
  const marge = choisies.length > 1 ? 24 : 0;
  const [l, h] = [1920 / colonnes, 1080 / colonnes];
  const haut = (1080 - Math.ceil(choisies.length / colonnes) * h) / 2;
  for (const [i, diapo] of choisies.entries()) {
    await dessiner(ctx, diapo, (i % colonnes) * l + marge / 2, haut + Math.floor(i / colonnes) * h + marge / 2, l - marge, h - marge);
  }
  return new Promise((fini) => { toile.toBlob(fini, 'image/jpeg', 0.92); });
}

const exporter = (bouton, choisies, precision) => pendant(bouton, 'Préparation…', async () => {
  await telecharger(await api(`${adresse}/export-image${precision}`, { corps: await composer(choisies) }));
});
$('#exporter-image').addEventListener('click', (e) => exporter(e.currentTarget, [diapos[ici]], `?diapo=${diapos[ici].id}`));
$('#exporter-montage').addEventListener('click', (e) => exporter(e.currentTarget, diapos, ''));

// --- Le diaporama en plein écran : flèches pour avancer, Échap pour sortir ---

const scene = $('#scene');
let minuteur;
function jouer(rang) {
  ici = (rang + diapos.length) % diapos.length;
  const image = $('img', scene);
  image.src = diapos[ici].image;
  image.alt = alt(diapos[ici]);
  image.className = diapos[ici].eclaircie ? 'eclaircie' : '';
  $('.etiquette', scene).hidden = !diapos[ici].etiquette;
  $('figcaption', scene).textContent = diapos[ici].legende;
  clearTimeout(minuteur);
  minuteur = setTimeout(() => jouer(ici + 1), 5000);
}
$('#lancer').addEventListener('click', () => { jouer(ici); scene.showModal(); });
$('button', scene).addEventListener('click', () => scene.close());
scene.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') jouer(ici + 1);
  if (e.key === 'ArrowLeft') jouer(ici - 1);
});
scene.addEventListener('close', () => { clearTimeout(minuteur); afficher(); });

afficher();
