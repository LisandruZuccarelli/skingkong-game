// Tuto « plein écran » pour iPhone / iPad : Safari et Chrome sur iOS n'offrent pas le plein écran aux pages web,
// seulement aux sites ajoutés à l'écran d'accueil. Fenêtre unique (un nouveau toucher ne l'empile pas),
// avec une flèche vers le bouton Partager du navigateur.

const SHARE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6v10h12V11h-2"/></svg>';
const ADD_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';

/** Où se trouve le bouton Partager ? En haut à droite dans Chrome, Firefox et Edge sur iOS, en bas dans Safari. */
export function sharePlacement(ua) {
  return /CriOS|FxiOS|EdgiOS/.test(ua || '') ? 'top' : 'bottom';
}

const CSS = `
#ios-fs-hint { position: fixed; inset: 0; z-index: 10; background: rgba(6, 9, 30, .78); display: flex; align-items: center; justify-content: center;
  padding: 16px; font: 700 15px/1.4 -apple-system, system-ui, sans-serif; color: #eef4ff; -webkit-user-select: none; user-select: none; touch-action: manipulation;
  animation: iosHintIn .18s ease-out; }
#ios-fs-hint .card { position: relative; width: min(340px, 100%); background: #141a4a; border: 3px solid #7fd4ff; border-radius: 6px;
  box-shadow: 0 0 0 3px #0a0d24, 0 10px 30px rgba(0,0,0,.5); padding: 18px 18px 16px; }
#ios-fs-hint h2 { margin: 0 0 12px; font-size: 17px; letter-spacing: .04em; color: #ffd54a; text-transform: uppercase; }
#ios-fs-hint ol { margin: 0 0 16px; padding: 0; list-style: none; counter-reset: s; }
#ios-fs-hint li { counter-increment: s; display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; font-weight: 600; }
#ios-fs-hint li::before { content: counter(s); flex: 0 0 22px; height: 22px; border-radius: 50%; background: #7fd4ff; color: #0a0d24;
  font-weight: 800; font-size: 13px; display: flex; align-items: center; justify-content: center; margin-top: 1px; }
#ios-fs-hint .ico { display: inline-flex; vertical-align: -4px; padding: 1px 3px; margin: 0 1px; border-radius: 4px; background: #2a3478; color: #7fd4ff; }
#ios-fs-hint b { color: #fff; }
#ios-fs-hint button { display: block; width: 100%; padding: 11px; border: 0; border-radius: 4px; background: #ffd54a; color: #0a0d24;
  font: 800 15px -apple-system, system-ui, sans-serif; letter-spacing: .04em; text-transform: uppercase; cursor: pointer; }
#ios-fs-hint .arrow { position: fixed; width: 56px; height: 56px; color: #ffd54a; filter: drop-shadow(0 2px 4px rgba(0,0,0,.6)); }
/* Chrome iOS : la pointe de la flèche (42 px du bord gauche de l'icône) vise le bouton Partager, placé en proportion
   de la largeur d'écran (mesuré sur iPhone 16 : 91,5 % en vertical, 76,4 % en horizontal). */
#ios-fs-hint .arrow.top { top: max(2px, env(safe-area-inset-top)); left: calc(91.5vw - 42px); animation: iosHintTop 1s ease-in-out infinite; }
@media (orientation: landscape) { #ios-fs-hint .arrow.top { top: 2px; left: calc(76.4vw - 42px); } }
#ios-fs-hint .arrow.bottom { bottom: max(6px, env(safe-area-inset-bottom)); left: calc(50% - 28px); transform: rotate(180deg); animation: iosHintBottom 1s ease-in-out infinite; }
@keyframes iosHintIn { from { opacity: 0; } }
@keyframes iosHintTop { 50% { transform: translate(4px, -6px); } }
@keyframes iosHintBottom { 0%, 100% { transform: rotate(180deg); } 50% { transform: rotate(180deg) translateY(-8px); } }
@media (prefers-reduced-motion: reduce) { #ios-fs-hint, #ios-fs-hint .arrow { animation: none; } }
`;

/** Affiche le tuto (sans effet s'il est déjà ouvert). Renvoie true s'il vient d'être ouvert. */
export function showIosFullscreenHint(onClose) {
  if (typeof document === 'undefined' || document.getElementById('ios-fs-hint')) return false;
  if (!document.getElementById('ios-fs-hint-css')) {
    const st = document.createElement('style'); st.id = 'ios-fs-hint-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const where = sharePlacement(navigator.userAgent);
  const place = where === 'top' ? 'en haut à droite' : 'en bas de l\'écran';
  const el = document.createElement('div');
  el.id = 'ios-fs-hint';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'ios-fs-hint-title');
  el.innerHTML = `
    <svg class="arrow ${where}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      ${where === 'top' ? '<path d="M6 18 18 6M9 6h9v9"/>' : '<path d="M12 20V5M6 11l6-6 6 6"/>'}
    </svg>
    <div class="card">
      <h2 id="ios-fs-hint-title">Jouer en plein écran</h2>
      <ol>
        <li><span>Touche <span class="ico">${SHARE_ICON}</span> <b>Partager</b> ${place}</span></li>
        <li><span>Choisis <span class="ico">${ADD_ICON}</span> <b>Sur l'écran d'accueil</b>${where === 'bottom' ? ' (fais défiler si besoin)' : ''}</span></li>
        <li><span>Ouvre <b>SkingKong</b> depuis sa nouvelle icône : le jeu prend tout l'écran</span></li>
      </ol>
      <button type="button">Compris</button>
    </div>`;
  const close = (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    el.remove();
    if (onClose) onClose();
  };
  el.querySelector('button').addEventListener('click', close);
  // toucher en dehors de la carte : ferme aussi
  el.addEventListener('click', (e) => { if (!e.target.closest('.card')) close(e); });
  document.body.appendChild(el);
  el.querySelector('button').focus({ preventScroll: true });
  return true;
}
