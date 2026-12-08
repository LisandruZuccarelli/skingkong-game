// Surveillance des bugs : plantages du jeu, erreurs JavaScript imprévues et signalements des joueurs.
// Tout part de façon anonyme (ni pseudo ni e-mail) vers la table bug_reports (supabase/bugs.sql).
//  - une même erreur n'est envoyée qu'une fois par partie ; au plus 10 erreurs et 5 signalements par jour et par appareil ;
//  - hors ligne, les envois attendent dans une petite file (5 au plus) et repartent au lancement suivant ;
//  - le serveur regroupe les erreurs identiques (compteur « hits ») et plafonne le volume total.

const MAX_ERRORS_DAY = 10, MAX_REPORTS_DAY = 5, MAX_QUEUE = 5, TRAIL = 12;

/** Empreinte courte et stable d'une erreur (message + premier emplacement dans le code). */
export function fingerprint(kind, message, stack = '') {
  const frame = (String(stack).split('\n').find((l) => /:\d+:\d+/.test(l)) || '').replace(/\?[^:)]*/g, '').trim();
  const s = `${kind}|${String(message).replace(/\d+/g, '#')}|${frame}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

/** Retire ce qui pourrait identifier quelqu'un (adresses e-mail, jetons) et coupe les textes trop longs. */
export function scrub(s, max) {
  return String(s == null ? '' : s)
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/eyJ[\w-]{10,}\.[\w-]+\.[\w-]+/g, '[jeton]')
    .slice(0, max);
}

/** Erreurs qui ne viennent pas du jeu (extensions du navigateur, scripts tiers) : on les ignore. */
export function foreignError(message, source = '') {
  if (/^Script error\.?$/i.test(message) || /ResizeObserver loop/i.test(message)) return true;
  return /^(chrome|moz|safari|safari-web)-extension:/i.test(source);
}

export class BugReporter {
  /**
   * opts : { send(payload) → Promise, storage, version, now, context() → objet décrivant la situation }
   */
  constructor({ send, storage, version = 'dev', now = () => Date.now(), context = () => ({}) }) {
    this.send = send; this.st = storage; this.version = version; this.now = now; this.context = context;
    this.seen = new Set();
    this.trail = [];
    this.t0 = now();
  }

  /** Fil des derniers évènements (écran, état du niveau) joint à chaque envoi. */
  crumb(msg) {
    const t = Math.round((this.now() - this.t0) / 1000);
    if (this.trail.length && this.trail[this.trail.length - 1].m === msg) return;
    this.trail.push({ t, m: String(msg).slice(0, 40) });
    if (this.trail.length > TRAIL) this.trail.shift();
  }

  quota(kind) {
    const day = Math.floor(this.now() / 86400000);
    let q = this.st.get('bugs.quota');
    if (!q || q.day !== day) q = { day, errors: 0, reports: 0 };
    const field = kind === 'report' ? 'reports' : 'errors';
    if (q[field] >= (kind === 'report' ? MAX_REPORTS_DAY : MAX_ERRORS_DAY)) return false;
    q[field]++;
    this.st.set('bugs.quota', q);
    return true;
  }

  payload(kind, message, stack, extra = {}) {
    let ctx = {};
    try { ctx = this.context() || {}; } catch (_) { ctx = { context: 'indisponible' }; }
    return {
      kind,
      fp: fingerprint(kind, message, stack),
      message: scrub(message, 300),
      stack: scrub(stack, 2000),
      version: this.version,
      context: { ...ctx, ...extra, trail: this.trail.slice() },
    };
  }

  /** Erreur du jeu. kind : 'crash' (le jeu est revenu au menu) ou 'error' (erreur isolée). Renvoie vrai si envoyée. */
  capture(err, kind = 'error') {
    const message = (err && (err.message || err.reason)) || String(err);
    const stack = (err && err.stack) || '';
    const p = this.payload(kind, message, stack);
    if (this.seen.has(p.fp)) return false;
    this.seen.add(p.fp);
    if (!this.quota(kind)) return false;
    this.deliver(p);
    return true;
  }

  /** Signalement écrit par un joueur. Lève une erreur lisible si refusé (le formulaire l'affiche). */
  async report(text) {
    const t = String(text || '').trim();
    if (t.length < 3) throw new Error('decris le probleme en quelques mots');
    if (!this.quota('report')) throw new Error('merci ! tu as deja envoye plusieurs signalements aujourd\'hui');
    const p = this.payload('report', t, '');
    p.fp = fingerprint('report', t + this.now(), '');
    await this.deliver(p, true);
  }

  async deliver(p, strict = false) {
    try { await this.send(p); }
    catch (e) {
      // hors ligne : on garde quelques envois pour plus tard (un signalement est toujours gardé)
      const q = (this.st.get('bugs.queue') || []).concat(p).slice(-MAX_QUEUE);
      this.st.set('bugs.queue', q);
      if (strict && !/connexion/i.test(String(e.message))) throw e;
    }
  }

  /** Renvoie la file d'attente (au lancement). */
  async flush() {
    const q = this.st.get('bugs.queue') || [];
    if (!q.length) return 0;
    this.st.set('bugs.queue', []);
    let sent = 0;
    for (const p of q) {
      try { await this.send(p); sent++; }
      catch (_) { this.st.set('bugs.queue', (this.st.get('bugs.queue') || []).concat(p).slice(-MAX_QUEUE)); }
    }
    return sent;
  }
}
