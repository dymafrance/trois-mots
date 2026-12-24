// Le Souffleur : il compte la durée, les pauses et le volume pendant qu'on lit. Des mesures, rien d'autre.
// Le micro est écouté dans le navigateur : aucun son ne part vers le serveur, aucun n'est enregistré.
import { $, api, echapper, parametre } from './commun.js';

const PAS = 50; // une mesure du volume toutes les 50 millisecondes
const PAUSE = 500; // un silence d'une demi-seconde compte pour une pause

// Le volume moyen des moments parlés, en décibels : 0 est le plus fort que le micro sache noter.
// Sous -40, on tend l'oreille : « bas ». Au-dessus de -20, on parle fort ou très près du micro : « fort ».
const enVolume = (decibels) => (decibels < -40 ? 'bas' : decibels > -20 ? 'fort' : 'moyen');

const liste = (await api('/api/discours')).filter((d) => d.texte);
$('#choix').innerHTML = liste.map((d) => `<option value="${d.id}">Pour ${echapper(d.personne)}</option>`).join('');
if (liste.some((d) => d.id === parametre('id'))) $('#choix').value = parametre('id');

let paragraphes = [];
function afficherTexte() {
  const { texte } = liste.find((d) => d.id === $('#choix').value);
  paragraphes = texte.split(/\n{2,}/);
  $('#pupitre').textContent = texte;
  $('#fin').innerHTML = paragraphes.map((p, i) => `<option value="${i + 1}">${i === paragraphes.length - 1 ? 'La fin' : `« …${echapper(p.trim().split(/\s+/).slice(-3).join(' '))} »`}</option>`).reverse().join('');
}
if (liste.length) afficherTexte();
$('#choix').addEventListener('change', afficherTexte);

let ecoute = null;
$('#micro').addEventListener('click', async () => {
  $('#erreur').textContent = '';
  if (ecoute) return terminer();
  try {
    await commencer();
  } catch {
    $('#erreur').textContent = "Le micro n'est pas accessible. Autorisez-le dans le navigateur, puis recommencez.";
  }
});

async function commencer() {
  const flux = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: false, autoGainControl: false } });
  const contexte = new AudioContext();
  const analyse = contexte.createAnalyser();
  contexte.createMediaStreamSource(flux).connect(analyse);
  const echantillon = new Float32Array(analyse.fftSize);
  const mesures = [];
  const minuteur = setInterval(() => {
    analyse.getFloatTimeDomainData(echantillon);
    const puissance = Math.sqrt(echantillon.reduce((s, v) => s + v * v, 0) / echantillon.length);
    const decibels = Math.max(-100, 20 * Math.log10(puissance || 1e-5));
    mesures.push({ instant: performance.now(), decibels });
    $('#niveau').style.width = `${Math.max(0, Math.min(100, (decibels + 60) * 1.8))}%`;
  }, PAS);
  ecoute = { flux, contexte, minuteur, mesures };
  $('#micro').textContent = "J'ai fini";
  $('#mesures').hidden = true;
}

function terminer() {
  const { flux, contexte, minuteur, mesures } = ecoute;
  ecoute = null;
  clearInterval(minuteur);
  flux.getTracks().forEach((piste) => piste.stop());
  contexte.close();
  $('#niveau').style.width = 0;
  $('#micro').textContent = 'Recommencer';

  const resultat = mesurer(mesures);
  if (!resultat) {
    $('#erreur').textContent = "Aucune voix entendue. Vérifiez votre micro, puis recommencez.";
    return;
  }
  const mots = paragraphes.slice(0, Number($('#fin').value)).join(' ').match(/[\p{L}\p{N}]+/gu).length;
  $('#m-duree').textContent = enTemps(resultat.duree);
  $('#m-debit').textContent = `${Math.round(mots / (resultat.duree / 60000))} mots/min`;
  $('#m-pauses').textContent = resultat.pauses.length;
  $('#m-longue').textContent = resultat.pauses.length ? `${(Math.max(...resultat.pauses) / 1000).toFixed(1).replace('.', ',')} s` : 'aucune';
  $('#m-volume').textContent = enVolume(resultat.volume);
  $('#mesures').hidden = false;
}

// De la première à la dernière parole : durée, silences d'au moins une demi-seconde, volume moyen des moments parlés.
function mesurer(mesures) {
  const tries = mesures.map((m) => m.decibels).sort((a, b) => a - b);
  const fort = tries[Math.floor(tries.length * 0.95)] ?? -100;
  if (fort < -55) return null;
  const paroles = mesures.filter((m) => m.decibels > fort - 22);
  const pauses = paroles.slice(1).map((m, i) => m.instant - paroles[i].instant).filter((ecart) => ecart >= PAUSE);
  return {
    duree: Math.max(1000, paroles.at(-1).instant - paroles[0].instant),
    pauses,
    volume: paroles.reduce((s, m) => s + m.decibels, 0) / paroles.length,
  };
}

const enTemps = (ms) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`;
};
