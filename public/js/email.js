// Un e-mail ou un SMS de la boîte d'envoi, tel qu'il s'affiche.
import { echapper, dateCourte } from './commun.js';

const ENVOIS = {
  assistant: "Envoyé par l'assistant IA",
  relu: 'Relu et envoyé par vous',
  relance: 'Relance de Trois Mots',
  sms: 'SMS',
  equipe: "Envoyé par l'équipe",
  accuse: 'Accusé de réception',
};

// La dernière ligne d'une relance est un lien.
const corps = (m) => {
  const texte = echapper(m.corps);
  return m.envoi === 'relance' ? texte.replace(/.+$/, (stop) => `<a href="/ne-plus-recevoir?message=${encodeURIComponent(m.id)}">${stop}</a>`) : texte;
};

export const email = (m) => `
  <article class="email">
    <dl><dt>De</dt><dd>${echapper(m.de)}</dd><dt>À</dt><dd>${echapper(m.a)}</dd>${m.objet ? `<dt>Objet</dt><dd>${echapper(m.objet)}</dd>` : ''}</dl>
    <p>${corps(m)}</p>
    <p class="doux petit" style="margin-top: 12px">${ENVOIS[m.envoi]} · ${dateCourte(m.date)}</p>
  </article>`;
