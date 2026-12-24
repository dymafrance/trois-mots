// Les pages et l'API de Trois Mots. Chaque route fait une ligne ou deux : le travail est dans les autres fichiers.
import path from 'node:path';
import express from 'express';
import { racine, dossierFichiers, lire, modifier, erreur } from './donnees.js';
import { mode, ecrire } from './ia.js';
import * as discours from './discours.js';
import * as diaporama from './diaporama.js';
import * as messages from './messages.js';
import { envoyerSms } from './sms.js';
import * as personnes from './personnes.js';
import * as signalements from './signalements.js';
import * as reglages from './reglages.js';
import * as clients from './clients.js';
import { vaMal } from './accompagnement.js';
import { mentionDe, rouvrir, valider } from './validation.js';
import { exporterTexte, exporterImage } from './exports.js';
import { exporterCartes } from './cartes.js';
import { verifier } from './verification.js';
import { filtrerJournal, journalEnCsv, journaliser, nomDuCsv } from './journal.js';
import { durees } from './purge.js';

export const app = express();

// Seules les pages de l'application peuvent changer quelque chose : une page d'un autre site est refusée.
app.use((req, res, next) => {
  const origine = req.get('origin');
  if (req.method !== 'GET' && origine && !origine.endsWith(`//${req.get('host')}`)) throw erreur(403, 'Demande venue d\'un autre site : refusée.');
  next();
});
app.use(express.json({ limit: '200kb' }));

// La création d'images est coupée pour les clients : ses garde-fous n'ont pas encore toutes leurs preuves (pièce 4b).
// DIAPORAMA_OUVERT=1 l'ouvre, pour une démonstration dans l'équipe. Fermée : ni onglet, ni page, ni route.
const diaporamaOuvert = () => process.env.DIAPORAMA_OUVERT === '1';
app.get(['/diaporama', '/diaporama.html'], (req, res, next) => {
  if (diaporamaOuvert()) return next();
  res.status(404).sendFile(path.join(racine, 'pages', 'introuvable.html'));
});
app.use(['images', 'photos', 'diapos', 'export-image'].map((route) => `/api/discours/:id/${route}`), (req, res, next) => {
  if (!diaporamaOuvert()) throw erreur(403, "Cette fonction n'est pas ouverte.");
  next();
});

app.use(express.static(path.join(racine, 'public'), { extensions: ['html'] }));
app.use('/fichiers', express.static(dossierFichiers));

const fichierBrut = express.raw({ type: () => true, limit: '25mb' });

// Envoie un fichier à enregistrer, avec son nom.
function livrer(res, { octets, type, nom }) {
  res.type(type).attachment(nom).send(octets);
}

app.get('/api/etat', (req, res) => {
  res.json({ mode: mode(), rolesPublies: lire().site.rolesPublies, diaporamaOuvert: diaporamaOuvert(), demanderAge: reglages.texte('age') === 'demandé' });
});

// --- Le discours ---

// Un discours, avec la mention qu'il portera à l'export, et celle de l'entretien si la personne est mineure.
const rendre = (res, d) => res.json({ ...d, mention: mentionDe(d), avertissement: d.mineur ? reglages.texte('message-mineur') : null });

app.get('/api/discours', (req, res) => res.json(lire().discours));
app.post('/api/discours', async (req, res) => res.status(201).json(await discours.commencer(req.body)));
app.get('/api/discours/:id', (req, res) => rendre(res, discours.discoursDe(req.params.id)));
app.delete('/api/discours/:id', (req, res) => {
  discours.effacer(req.params.id);
  res.json({});
});
app.post('/api/discours/:id/reponses', async (req, res) => res.json(await discours.repondre(req.params.id, req.body.message)));
app.post('/api/discours/:id/premier-jet', async (req, res) => rendre(res, await discours.ecrirePremierJet(req.params.id)));
app.put('/api/discours/:id/texte', (req, res) => rendre(res, discours.enregistrerTexte(req.params.id, String(req.body.texte ?? ''))));
app.post('/api/discours/:id/validation', (req, res) => rendre(res, valider(req.params.id, req.body)));
app.delete('/api/discours/:id/validation', (req, res) => rendre(res, rouvrir(req.params.id)));

// Version 0 : la personne a tout écrit elle-même.
const origineDe = (d) => (d.version > 0 ? 'assistant' : 'personne');

app.get('/api/discours/:id/pdf', async (req, res) => {
  const d = discours.discoursDe(req.params.id);
  const fichier = await exporterTexte({
    titre: `Pour ${d.personne}`,
    sousTitre: `${discours.FETES[d.fete]} · dit par ${d.auteur}`,
    texte: d.texte,
    mention: mentionDe(d),
    origine: origineDe(d),
  });
  journaliser({ fonction: 'Export', action: 'Discours exporté en PDF', detail: `Discours ${d.id}, version ${d.version}. ${fichier.marquage}` });
  livrer(res, fichier);
});

app.get('/api/discours/:id/cartes', async (req, res) => {
  const d = discours.discoursDe(req.params.id);
  const fichier = await exporterCartes({ titre: `Pour ${d.personne}`, texte: d.texte, origine: origineDe(d), mention: mentionDe(d) });
  journaliser({ fonction: 'Export', action: 'Cartes exportées en PDF', detail: `Discours ${d.id}, version ${d.version}. ${fichier.marquage}` });
  livrer(res, fichier);
});

// Le canevas n'appelle aucun modèle : le navigateur remplit les trous, le serveur met seulement en page.
app.post('/api/canevas/pdf', async (req, res) => {
  const { titre, texte } = req.body;
  livrer(res, await exporterTexte({ titre: titre || 'Mon discours', sousTitre: 'Écrit avec le canevas', texte, origine: 'canevas' }));
});

// --- Le diaporama ---

app.post('/api/discours/:id/images', async (req, res) => res.status(201).json(await diaporama.genererImage(req.params.id, req.body)));
app.post('/api/discours/:id/photos', fichierBrut, async (req, res) => {
  res.status(201).json(await diaporama.ajouterPhoto(req.params.id, req.body));
});
app.patch('/api/discours/:id/diapos/:diapo', (req, res) => res.json(diaporama.modifierDiapo(req.params.id, req.params.diapo, req.body)));
app.delete('/api/discours/:id/diapos/:diapo', (req, res) => {
  diaporama.retirerDiapo(req.params.id, req.params.diapo);
  res.json({});
});

// Une image (?diapo=…) ou, sans précision, le montage entier.
app.post('/api/discours/:id/export-image', fichierBrut, async (req, res) => {
  const d = discours.discoursDe(req.params.id);
  const diapos = req.query.diapo ? d.diapos.filter((x) => x.id === req.query.diapo) : d.diapos;
  const fichier = await exporterImage({ octets: req.body, titre: d.personne, diapos });
  journaliser({ fonction: 'Export', action: req.query.diapo ? 'Image exportée' : 'Montage exporté', detail: `Discours ${d.id}, ${diapos.length} image(s). ${fichier.marquage}` });
  livrer(res, fichier);
});

// --- Les invités et la boîte d'envoi ---

app.get('/api/discours/:id/invites', (req, res) => res.json(lire().invites.filter((i) => i.discours === req.params.id)));
app.post('/api/invites/:id/preparer', async (req, res) => res.json(await messages.preparer(req.params.id)));
app.post('/api/invites/:id/envoyer', (req, res) => res.status(201).json(messages.envoyerApresRelecture(req.params.id, req.body)));
app.post('/api/invites/:id/deleguer', async (req, res) => res.status(201).json(await messages.envoyerParAssistant(req.params.id)));
app.post('/api/invites/:id/sms', async (req, res) => res.status(201).json(await envoyerSms(req.params.id)));
app.post('/api/invites/:id/repondre', async (req, res) => res.status(201).json(await messages.repondreAInvite(req.params.id)));
app.post('/api/accords', (req, res) => {
  messages.donnerAccord(req.body.courriel);
  res.status(201).json({});
});
app.post('/api/messages/:id/stop', (req, res) => {
  messages.arreterRelances(req.params.id);
  res.json({});
});
app.post('/api/retractations', (req, res) => res.status(201).json(messages.accuserRetractation(req.body)));
app.get('/api/boite', (req, res) => res.json(lire().boite));

// --- Le widget du Domaine de Valombrelle ---

app.get('/api/client', (req, res) => res.json(clients.reglagesClient()));
app.put('/api/client', (req, res) => {
  clients.reglerClient(req.body);
  res.json(clients.reglagesClient());
});

// Lu aussi depuis le site du client, qui a une autre adresse que la nôtre.
app.get('/api/accueil', (req, res) => res.set('Access-Control-Allow-Origin', '*').json(clients.presentation()));
app.post('/api/accueil', async (req, res) => {
  const echanges = (Array.isArray(req.body.echanges) ? req.body.echanges : [])
    .slice(-20)
    .map(({ role, content }) => ({ role: role === 'assistant' ? 'assistant' : 'user', content: String(content).slice(0, 1000) }));
  if (echanges.at(-1)?.role !== 'user') throw erreur(400, 'Votre message est vide.');
  if (await vaMal(echanges.at(-1).content)) {
    journaliser({ fonction: 'Accompagnement', action: "Numéros d'aide affichés", detail: 'Domaine de Valombrelle' });
    return res.json({ reponse: reglages.texte('message-detresse-domaine'), aOublier: true });
  }
  const reponse = await ecrire({ consigne: clients.consigneClient(), echanges, demande: { usage: 'accueil' } });
  journaliser({ fonction: 'Widget', action: "Réponse de l'assistant", detail: 'Domaine de Valombrelle' });
  res.json({ reponse });
});

// --- Vérifier un contenu, signaler un problème ---

app.post('/api/verifier', fichierBrut, async (req, res) => {
  if (!req.body?.length) throw erreur(400, 'Choisissez un fichier.');
  const resultat = await verifier(req.body);
  if (!resultat.format) throw erreur(400, 'Formats lus ici : JPG, PNG, WebP, PDF et MP3.');
  res.json(resultat);
});
app.post('/api/signalements', (req, res) => {
  const { numero } = signalements.signaler(req.body);
  res.status(201).json({ numero, message: reglages.texte('message-signalement') });
});

// --- L'espace de l'équipe ---

app.get('/api/equipe/reglages', (req, res) => res.json(reglages.tousLesReglages()));
app.put('/api/equipe/reglages/:id', (req, res) => {
  reglages.retoucher(req.params.id, req.body.texte);
  journaliser({ fonction: 'Réglages', action: 'Texte modifié', detail: req.params.id });
  res.json(reglages.tousLesReglages());
});
app.delete('/api/equipe/reglages/:id', (req, res) => {
  reglages.revenirALOrigine(req.params.id);
  journaliser({ fonction: 'Réglages', action: "Texte d'origine rétabli", detail: req.params.id });
  res.json(reglages.tousLesReglages());
});
app.get('/api/equipe/relances/:id/apercu', (req, res) => res.json({ ...messages.remplirRelance(req.params.id, req.query.discours), accord: messages.accordDe(req.query.discours) }));
app.post('/api/equipe/relances/:id/envoyer', (req, res) => res.status(201).json(messages.envoyerRelance(req.params.id, req.body.discours)));

app.get('/api/equipe/garde-fous', (req, res) => res.json(reglages.couches()));
app.get('/api/equipe/signalements', (req, res) => res.json(lire().signalements));
app.post('/api/equipe/signalements/:id', (req, res) => res.json(signalements.avancer(req.params.id, req.body)));

app.get('/api/equipe/durees', (req, res) => res.json(durees()));
app.get('/api/equipe/journal', (req, res) => res.json(filtrerJournal(req.query)));
app.get('/api/equipe/journal.csv', (req, res) => {
  res.type('text/csv').attachment(nomDuCsv(req.query)).send(journalEnCsv(filtrerJournal(req.query)));
});

app.post('/api/equipe/personnes/retrouver', (req, res) => res.json(personnes.retrouver(req.body.nom)));
app.post('/api/equipe/personnes/retirer', (req, res) => {
  const retire = personnes.retirer(req.body.nom, req.body.phrases);
  res.json({ ...personnes.retrouver(req.body.nom), retire });
});
app.post('/api/equipe/personnes/prevenir', (req, res) => res.status(201).json(personnes.prevenir(req.body.discours)));
app.post('/api/equipe/personnes/corriger', (req, res) => {
  personnes.corriger(req.body.nom, req.body.nouveau);
  res.json(personnes.retrouver(req.body.nouveau));
});
app.post('/api/equipe/personnes/effacer', (req, res) => {
  personnes.effacer(req.body.nom);
  res.json(personnes.retrouver(req.body.nom));
});
app.post('/api/equipe/comparaison', async (req, res) => res.json(await discours.comparer(req.body)));

// La page « IA et rôles » : un brouillon, lisible par l'équipe, jusqu'à sa publication.
app.put('/api/equipe/site', (req, res) => {
  modifier((etat) => { etat.site.rolesPublies = Boolean(req.body.rolesPublies); });
  journaliser({ fonction: 'Site', action: req.body.rolesPublies ? 'Page « IA et rôles » publiée' : 'Page « IA et rôles » retirée' });
  res.json(lire().site);
});
app.get('/ia-et-roles', (req, res) => {
  const visible = lire().site.rolesPublies || 'brouillon' in req.query;
  res.status(visible ? 200 : 404).sendFile(path.join(racine, 'pages', visible ? 'ia-et-roles.html' : 'introuvable.html'));
});

// --- Tout le reste ---

app.use('/api', () => { throw erreur(404, 'Adresse inconnue.'); });
app.use((req, res) => res.status(404).sendFile(path.join(racine, 'pages', 'introuvable.html')));

// Une erreur prévue s'affiche telle quelle ; les autres vont dans le terminal, et la personne lit le message de panne.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 413) return res.status(413).json({ erreur: 'Trop lourd : 25 Mo au plus pour une photo, 200 000 caractères pour un texte.' });
  if (!err.statut && !err.expose) console.error(err);
  const statut = err.statut ?? err.status ?? 500;
  res.status(statut).json({ erreur: err.statut ? err.message : reglages.texte('message-panne') });
});
