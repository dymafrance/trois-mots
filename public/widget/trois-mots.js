// Le widget que les clients posent sur leur site, avec une seule ligne :
// <script src="…/widget/trois-mots.js"></script>
(async () => {
  const { src } = document.currentScript;
  // Le prénom vient des réglages du client. Le mot « IA » vient d'ici : rien, dans la page du client, ne le retire.
  const { prenom } = await (await fetch(new URL('/api/accueil', src))).json();

  const cadre = document.createElement('iframe');
  cadre.title = `Conversation avec ${prenom} (IA)`;
  cadre.style.cssText = 'position:fixed;right:32px;bottom:112px;width:500px;max-width:calc(100vw - 32px);height:min(690px,calc(100vh - 140px));border:0;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.28);background:#fff;z-index:9999';
  cadre.hidden = true;

  const bouton = document.createElement('button');
  bouton.style.cssText = 'position:fixed;right:32px;bottom:32px;padding:16px 28px;border:0;border-radius:999px;background:#b3245b;color:#fff;font:700 20px system-ui,sans-serif;cursor:pointer;z-index:9999;box-shadow:0 12px 28px rgba(0,0,0,.25)';
  bouton.textContent = `Écrire à ${prenom} (IA)`;
  bouton.setAttribute('aria-expanded', 'false');
  bouton.addEventListener('click', () => {
    cadre.src ||= new URL('/widget/', src).href;
    cadre.hidden = !cadre.hidden;
    bouton.setAttribute('aria-expanded', String(!cadre.hidden));
    bouton.textContent = cadre.hidden ? `Écrire à ${prenom} (IA)` : 'Fermer';
    if (!cadre.hidden) cadre.contentWindow?.postMessage('trois-mots:ouvrir', '*');
  });
  // Échap, dans la fenêtre : elle se ferme, et le clavier revient sur le bouton.
  addEventListener('message', (e) => {
    if (e.source !== cadre.contentWindow || e.data !== 'trois-mots:fermer' || cadre.hidden) return;
    bouton.click();
    bouton.focus();
  });
  // Le bouton avant la fenêtre : au clavier, on arrive d'abord sur lui.
  document.body.append(bouton, cadre);
})();
