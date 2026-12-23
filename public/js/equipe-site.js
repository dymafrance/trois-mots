// La page « IA et rôles » : un brouillon, puis une page publiée.
import { $, api, pendant } from './commun.js';

let { rolesPublies } = await api('/api/etat');
function afficher() {
  $('#lien-roles').href = rolesPublies ? '/ia-et-roles' : '/ia-et-roles?brouillon';
  $('#etat-roles').textContent = rolesPublies ? 'En ligne' : 'Brouillon';
  $('#etat-roles').className = `puce ${rolesPublies ? 'vert' : 'jaune'}`;
  $('#publier').textContent = rolesPublies ? 'Retirer « IA et rôles » du site' : 'Publier « IA et rôles »';
}
$('#publier').addEventListener('click', async (e) => {
  await pendant(e.currentTarget, 'Un instant…', async () => {
    ({ rolesPublies } = await api('/api/equipe/site', { methode: 'PUT', corps: { rolesPublies: !rolesPublies } }));
  });
  $('#pied-roles')?.toggleAttribute('hidden', !rolesPublies);
  afficher();
});
afficher();
