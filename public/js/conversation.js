// Une conversation avec l'assistant. Le même bloc sert à l'entretien et au widget posé chez un client.
import { echapper } from './commun.js';

// `envoyer` reçoit le message de la personne, et rend la réponse de l'assistant, suivie parfois d'un rappel.
export function conversation(bloc, { nom, sousTitre, mention = 'Vous parlez à une IA, pas à une personne.', messages, invite, envoyer }) {
  bloc.classList.add('conversation');
  bloc.innerHTML = `
    <header>
      <img src="/images/logo.svg" alt="">
      <div><strong>${echapper(nom)}</strong><span class="doux">${echapper(sousTitre)}</span></div>
    </header>
    <p class="mention" id="mention">${echapper(mention)}</p>
    <div class="fil" role="log" aria-live="polite" aria-label="Conversation" tabindex="0"></div>
    <form>
      <span class="badge-ia" aria-hidden="true">IA</span>
      <label class="lecteur-seul" for="reponse">Votre message à l'IA</label>
      <textarea id="reponse" aria-describedby="mention" placeholder="${echapper(invite)}" required></textarea>
      <button class="bouton">Envoyer</button>
    </form>`;

  const fil = bloc.querySelector('.fil');
  const champ = bloc.querySelector('textarea');
  const bouton = bloc.querySelector('button');
  const ajouter = ({ role, content }) => {
    const p = document.createElement('p');
    p.className = role;
    p.textContent = content;
    fil.append(p);
    fil.scrollTop = fil.scrollHeight;
    return p;
  };
  messages.forEach(ajouter);

  bloc.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = champ.value.trim();
    if (!message) return;
    ajouter({ role: 'user', content: message });
    champ.value = '';
    bouton.disabled = true;
    const attente = ajouter({ role: 'assistant', content: '…' });
    try {
      const [reponse, ...suite] = [await envoyer(message)].flat();
      attente.textContent = reponse;
      suite.forEach(ajouter);
    } catch (erreur) {
      attente.textContent = erreur.message;
      champ.value = message;
    }
    fil.scrollTop = attente.offsetTop - fil.offsetTop - 24; // une longue réponse se lit depuis son début
    bouton.disabled = false;
    champ.focus();
  });
  // Entrée envoie, Maj + Entrée passe à la ligne.
  champ.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    if (!bouton.disabled) bloc.querySelector('form').requestSubmit();
  });
}
