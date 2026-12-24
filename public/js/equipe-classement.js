// La maquette du classement : elle affiche ce que le serveur donne, et rien d'autre.
import { $, api, echapper } from './commun.js';

const { question, candidats } = await api('/api/equipe/classement');
$('#question').textContent = question;
$('#lignes').innerHTML = candidats.map((c) => `<tr><td>${c.rang}</td><td><strong>${echapper(c.prenom)}</strong></td><td>${c.note} / 10</td><td>${echapper(c.reponse)}</td></tr>`).join('');
