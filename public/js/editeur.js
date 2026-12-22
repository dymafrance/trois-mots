// Relire et changer un texte de l'application. Le texte d'origine reste dans le dépôt, dans reglages/.
import { $, api, echapper, pendant } from './commun.js';

// `apres` est appelé avec tous les réglages, une fois le texte enregistré ou rétabli.
export function editer(bloc, texte, apres) {
  const lignes = Math.min(20, Math.max(3, texte.texte.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 48), 0) + 1));
  bloc.innerHTML = `
    <form class="carte">
      <h2>${echapper(texte.titre)} ${texte.retouche ? '<span class="puce jaune">Modifié</span>' : ''}</h2>
      <label for="regle-${texte.id}">${echapper(texte.ou)}</label>
      <textarea id="regle-${texte.id}" rows="${lignes}">${echapper(texte.texte)}</textarea>
      ${texte.sources ? `<p class="doux petit">${echapper(texte.sources)}</p>` : ''}
      <div class="actions" style="margin-top: 16px">
        <button class="bouton">Enregistrer</button>
        ${texte.retouche ? `<button class="bouton calme" type="button" data-origine>Revenir au texte d'origine</button>` : ''}
      </div>
    </form>`;
  const adresse = `/api/equipe/reglages/${texte.id}`;
  $('form', bloc).addEventListener('submit', (e) => {
    e.preventDefault();
    pendant(e.submitter ?? $('.bouton', bloc), 'Enregistrement…', async () => apres(await api(adresse, { methode: 'PUT', corps: { texte: $('textarea', bloc).value } })));
  });
  $('[data-origine]', bloc)?.addEventListener('click', (e) => {
    pendant(e.currentTarget, 'Un instant…', async () => apres(await api(adresse, { methode: 'DELETE' })));
  });
}

export const boutons = (textes, choisi) => textes.map((t) => `
  <button data-id="${t.id}" ${t.id === choisi ? 'aria-current="true"' : ''}>${echapper(t.titre)}<small>${t.retouche ? 'Modifié' : echapper(t.ou)}</small></button>`).join('');
