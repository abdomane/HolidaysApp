/* Choix du Juz, félicitations et confettis. */
import {SAR, SFR} from '../../data/sourates.js';
import {today} from '../../core/dates.js';
import {safely} from '../../core/outils.js';
import {AR, G, L} from '../../i18n/langue.js';
import {N} from '../../i18n/nombres.js';
import {$} from '../dom.js';
import {save, st} from '../../state/store.js';
import {has} from '../../state/enfant.js';
import {newBadges} from '../../regles/etoiles.js';
import {aFeter} from '../../core/declaration.js';
import {NB, esc, wj} from '../../core/texte.js';
import {ill} from './illustrations.js';
import {ui} from '../../state/interface.js';
import {dfTitle} from '../../regles/famille.js';
import {mWhat} from '../../regles/libelles.js';
import {juzCount, plan} from '../../core/memorisation.js';
import {badge} from './badge.js';
import {flower} from './dessins.js';
import {buzz, sync} from '../render.js';
import {openSheet} from './fenetres.js';

export function juzSheet() {
  const d = ui.day,
    cnt = juzCount(st),
    sel = new Set((st.d[d] || {}).j || []),
    list = st.s.rev.l;
  /* « Tour » de révision : une sourate déjà révisée un autre jour est grisée tant qu'il en reste
     qui l'ont été moins souvent. Quand toutes sont à égalité, plus aucune n'est grisée. */
  const autres = n => (cnt[n] || 0) - (sel.has(n) ? 1 : 0),
    mini = Math.min(...list.map(autres)),
    passee = n => !sel.has(n) && autres(n) > mini;
  const idea = list
    .filter(n => !sel.has(n))
    .sort((a, b) => (cnt[a] || 0) - (cnt[b] || 0))
    .slice(0, 3);
  const grisees = list.some(passee);
  openSheet(
    `<h2 id="sht">${L('Mes sourates révisées', 'سوري المراجَعة')}</h2><p class="lead">${L(`Touche les sourates que tu as révisées ${d === today() ? 'aujourd’hui' : 'ce jour-là'}.`, G(`اضغطي على السور التي راجعتِها ${d === today() ? 'اليوم' : 'في ذلك اليوم'}.`, `اضغط على السور التي راجعتَها ${d === today() ? 'اليوم' : 'في ذلك اليوم'}.`))}</p>${idea.length ? `<p class="sugt">${L(`Idées pour réviser${NB}: `, 'أفكار للمراجعة: ')}${idea.map(n => esc(AR() ? SAR[n - 1] : wj(SFR[n - 1]))).join(L(', ', '، '))}</p>` : ''}
    ${grisees ? `<p class="sugt">${L('Les sourates en gris ont déjà été révisées : commence par les autres.', G('السور الرمادية سبق أن راجعتِها: ابدئي بالأخرى.', 'السور الرمادية سبق أن راجعتَها: ابدأ بالأخرى.'))}</p>` : ''}
    <div class="sg">${list.map(n => `<button class="sb${sel.has(n) ? ' on' : ''}${passee(n) ? ' past' : ''}" data-act="juz-t" data-n="${n}" aria-pressed="${sel.has(n)}"><span class="num">${n}</span><b class="ar" lang="ar">${SAR[n - 1]}</b><small>${esc(wj(SFR[n - 1]))}</small>${cnt[n] ? `<em>×${cnt[n]}</em>` : ''}</button>`).join('')}</div>
    <div class="shf"><button class="btn" style="--c:var(--j);--cd:var(--j-d)" data-act="close">${L('C’est noté', 'تمّ التسجيل')}</button></div>`,
    {onClose: () => sync()},
  );
}
/* Une récitation confirmée par le parent se fête une fois, quand l'enfant retrouve la tablette ; jamais par-dessus une
   autre fenêtre (« Qui utilise la tablette ? ») : elle attend le prochain affichage. */
export function feterRecitation() {
  if (ui.view === 'parent' || !aFeter(st)) return;
  setTimeout(() => {
    const v = aFeter(st);
    if (!v || ui.fa || ui.view === 'parent' || !$('#sheet').hidden) return;
    const recit = v.dem;
    delete v.dem;
    celebrate({recit, badges: newBadges(st, plan(st))});
    save();
  }, 380);
}
export function celebrate(o) {
  const P = plan(st),
    nm = st.s.name.trim(),
    bs = (o.badges || []).map(b => `<div class="celb">${badge(b, 86)}<b>${esc(b.n)}</b></div>`).join('');
  const nb =
    (o.badges || []).length > 1
      ? L(`Nouveaux badges${NB}!`, 'شارات جديدة!')
      : L(`Nouveau badge${NB}!`, 'شارة جديدة!');
  let top = '',
    title,
    text = '',
    btn = `<button class="btn" data-act="close">${L(`Merci${NB}!`, 'شكرًا!')}</button>`;
  if (o.recit) {
    const {n, at} = o.recit;
    top = `<div class="celc">${ill('medal')}</div>`;
    title = L(`Sourate récitée${NB}!`, 'تمّ التسميع!');
    text = esc(
      L(
        `Machallah${nm ? ', ' + nm : ''}${NB}! Tu as récité ${mWhat(o.recit)}. Tu gagnes 10 étoiles et ta couronne.`,
        G(
          `ما شاء الله${nm ? ' يا ' + nm : ''}! سمّعتِ ${mWhat(o.recit)}. ربحتِ 10 نجوم وتاجك.`,
          `ما شاء الله${nm ? ' يا ' + nm : ''}! سمّعتَ ${mWhat(o.recit)}. ربحتَ 10 نجوم وتاجك.`,
        ),
      ),
    );
    /* une récitation d'un autre plan ou d'une sourate remplacée : son certificat est dans « Mes sourates » */
    const acte = st.rec?.at === at && has('h') ? 'data-act="see-cert"' : `data-act="sou" data-n="${n}"`;
    btn = `<button class="btn gold" ${acte}>${L('Voir mon certificat', 'عرض شهادتي')}</button>`;
  } else if (o.gift) {
    top = `<div class="celc g">${ill('gift')}</div>`;
    title = L('Récompense accordée', 'تمّت الموافقة على المكافأة');
    text = esc(L(`${o.gift}${NB}: profite bien${NB}!`, `${o.gift}: ${G('استمتعي!', 'استمتع!')}`));
  } else if (o.prize) {
    const df = o.prize;
    top = `<div class="celc">${ill('trophy')}</div>`;
    title =
      df.ty === 'e'
        ? L(`Défi d’équipe réussi${NB}!`, 'نجح تحدي الفريق!')
        : L(`Tu as gagné${NB}!`, G('فزتِ!', 'فزتَ!'));
    text = esc(
      L(
        `${dfTitle(df)}${NB}: bravo${df.b ? `, +${df.b} étoiles` : ''}.${df.pr ? ` Récompense${NB}: ${df.pr}.` : ''}`,
        `${dfTitle(df)}: مبروك${df.b ? `، +${N(df.b, 'st')}` : ''}.${df.pr ? ` المكافأة: ${df.pr}.` : ''}`,
      ),
    );
  } else if (o.full) {
    top = `${ill('owl-fete', 'ch')}${flower(o.full, P)}`;
    title = L(`Ta fleur a fleuri${NB}!`, 'تفتّحت زهرتك!');
    text = L(
      `Toutes tes missions sont faites. Bravo, machallah${NB}! Tu gagnes 2 étoiles en plus.`,
      G(
        'أنجزتِ كل مهامك. أحسنتِ، ما شاء الله! ربحتِ نجمتين إضافيتين.',
        'أنجزتَ كل مهامك. أحسنتَ، ما شاء الله! ربحتَ نجمتين إضافيتين.',
      ),
    );
  } else title = nb;
  openSheet(
    `<div class="cel">${top}<h2 id="sht">${title}</h2>${text ? `<p>${text}</p>` : ''}${bs ? `${top ? `<p class="celbt">${nb}</p>` : ''}<div class="celbs">${bs}</div>` : ''}${btn}</div>`,
  );
  confetti();
  buzz([25, 50, 25]);
}
function confetti() {
  if (safely(() => matchMedia('(prefers-reduced-motion: reduce)').matches, false)) return;
  const c = $('#cf'),
    x = c.getContext('2d');
  if (!x) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1),
    W = (c.width = innerWidth * dpr),
    H = (c.height = innerHeight * dpr);
  const cols = ['#E8337F', '#8E5CF7', '#0F9E7E', '#F0612A', '#3B86F2', '#FFC23D', '#FFFFFF'];
  const ps = Array.from({length: 150}, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3,
    y: H * 0.38,
    vx: (Math.random() - 0.5) * 20 * dpr,
    vy: (-Math.random() * 17 - 6) * dpr,
    s: (6 + Math.random() * 7) * dpr,
    r: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.3,
    c: cols[Math.floor(Math.random() * cols.length)],
    k: Math.random() < 0.5,
  }));
  let f = 0;
  c.hidden = false;
  const tick = () => {
    x.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.vy += 0.45 * dpr;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.r);
      x.fillStyle = p.c;
      if (p.k) {
        x.beginPath();
        x.arc(0, 0, p.s / 2, 0, 7);
        x.fill();
      } else x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      x.restore();
    }
    if (++f < 120) requestAnimationFrame(tick);
    else {
      x.clearRect(0, 0, W, H);
      c.hidden = true;
    }
  };
  requestAnimationFrame(tick);
}
