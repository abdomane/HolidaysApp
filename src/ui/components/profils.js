/* Premier lancement et profils des enfants. */
import {THEMES} from '../../data/themes.js';
import {okISO, span} from '../../core/dates.js';
import {AR, L} from '../../i18n/langue.js';
import {dLow} from '../../i18n/dates.js';
import {$} from '../dom.js';
import {st, store} from '../../state/store.js';
import {NB, esc} from '../../core/texte.js';
import {ui} from '../../state/interface.js';
import {initial, kidColor, kidName} from '../../state/enfant.js';
import {recit} from '../../core/memorisation.js';
import {openSheet} from './fenetres.js';
import {ill} from './illustrations.js';
import {OUVERT} from '../../sync/supabase/suivi.js';

function kidFields(s, p) {
  return `<label class="lab" for="${p}-name">${L('Prénom de l’enfant', 'اسم الطفل')}</label><input class="in" id="${p}-name" dir="auto" maxlength="30" autocomplete="off" value="${esc(s.name)}" placeholder="${L('Son prénom', 'الاسم')}" data-focus>
    <p class="lab" id="${p}-gl">${L('C’est', 'بنت أم ولد؟')}</p><div class="seg2" role="radiogroup" aria-labelledby="${p}-gl">${[
      ['f', L('une fille', 'بنت')],
      ['m', L('un garçon', 'ولد')],
    ]
      .map(
        ([v, l]) =>
          `<label><input type="radio" name="${p}-g" value="${v}" ${s.g === v ? 'checked' : ''}><span>${l}</span></label>`,
      )
      .join('')}</div>
    <p class="lab" id="${p}-tl">${L('Sa couleur', 'اللون')}</p><div class="ths" role="radiogroup" aria-labelledby="${p}-tl">${Object.entries(
      THEMES,
    )
      .map(
        ([id, t]) =>
          `<label class="th" style="--tm:${t.m}"><input type="radio" name="${p}-th" value="${id}" ${s.theme === id ? 'checked' : ''}><span></span><b>${L(t.n[0], t.n[1])}</b></label>`,
      )
      .join('')}</div>`;
}
export const radioVal = name => {
  const r = document.querySelector(`input[name="${name}"]:checked`);
  return r ? r.value : '';
};
const langue = (code, nom, choisie) =>
  `<label><input type="radio" name="ob-lang" value="${code}" ${choisie ? 'checked' : ''}><span>${nom}</span></label>`;
const choixLangue = () =>
  `<div class="seg2 lsw" role="radiogroup" aria-label="Langue · اللغة">` +
  `${langue('fr', 'Français', !AR())}${langue('ar', 'العربية', AR())}</div>`;
const moitie = (qui, action, image, titre, sous) =>
  `<button class="choix-b ${qui}" data-act="${action}">${image}<b>${titre}</b><span>${sous}</span></button>`;

/* Premier lancement : qui tient l'appareil ? Sans suivi à distance, il n'y a rien à choisir. */
export function onboard() {
  if (!OUVERT) return ficheEnfant();
  const enfant = moitie(
    'enfant',
    'ac-enfant',
    `<i aria-hidden="true">${ill('owl')}</i>`,
    L('Je suis un enfant', 'أنا طفل'),
    L('Touche ici', 'المس هنا'),
  );
  const parent = moitie(
    'parent',
    'fa-ouvrir',
    '<i aria-hidden="true">👨‍👩‍👧</i>',
    L('Je suis un parent', 'أنا من الوالدين'),
    L('Suivre mes enfants', 'متابعة أطفالي'),
  );
  const titre = L('Bienvenue dans Mes vacances', 'مرحبًا بكم في «عطلتي»');
  openSheet(
    `${choixLangue()}<h2 id="sht" class="choix-t" tabindex="-1" data-focus>${titre}</h2>
    <div class="choix-z" id="accueil">${enfant}${parent}</div>`,
    {lock: true, choix: true},
  );
  // la bannière « Version d'essai » reste au-dessus
  $('#sheet').style.top = `${$('#essai').offsetHeight}px`;
}

/* Ce qui est déjà écrit dans la fiche, gardé quand elle est redessinée ou quittée. */
export function garderBrouillon() {
  ui.obDraft = {
    name: $('#ob-name').value,
    g: radioVal('ob-g') || 'f',
    theme: radioVal('ob-th') || 'rasp',
    start: $('#ob-start').value,
    end: $('#ob-end').value,
    pin: $('#ob-pin').value,
  };
}

export function ficheEnfant() {
  const dft = ui.obDraft || {},
    s = {...st.s, ...dft};
  const retour = OUVERT
    ? `<button class="lnk choix-r" type="button" data-act="ac-retour">${L('Retour', 'رجوع')}</button>`
    : '';
  openSheet(
    `${retour}${choixLangue()}
    <div class="obh">${ill('owl-fete', 'oh')}</div><h2 id="sht">${L('Bienvenue dans Mes vacances', 'مرحبًا بكم في «عطلتي»')}</h2><p class="lead">${L('Quelques réglages pour Papa ou Maman. Vous pourrez ajouter d’autres enfants ensuite, dans l’Espace parent.', 'بعض الإعدادات لبابا أو ماما. يمكن إضافة أطفال آخرين لاحقًا في ركن الوالدين.')}</p>
    <form id="ob">${kidFields(s, 'ob')}
    <div class="two"><div><label class="lab" for="ob-start">${L('Premier jour', 'اليوم الأول')}</label><input class="in" type="date" id="ob-start" value="${esc(s.start)}"></div><div><label class="lab" for="ob-end">${L('Dernier jour', 'اليوم الأخير')}</label><input class="in" type="date" id="ob-end" value="${esc(s.end)}"></div></div>
    <p class="note" id="ob-note"></p>
    <label class="lab" for="ob-pin">${L('Code parent à 4 chiffres', 'رمز الوالدين من 4 أرقام')}</label><input class="in" id="ob-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="${L('Facultatif', 'اختياري')}" value="${esc(dft.pin || '')}">
    <p class="note">${L('Le code protège l’Espace parent, la validation de la récitation et les récompenses. La sourate à mémoriser (Al-\u2060Hashr par défaut), les sourates à réviser (Juz Amma par défaut), les tâches, les jours de centre de loisirs et les récompenses se règlent ensuite dans l’Espace parent.', 'يحمي الرمز ركن الوالدين وتأكيد التسميع والمكافآت. تُضبط لاحقًا في ركن الوالدين: السورة المراد حفظها (الحشر افتراضيًا)، وسور المراجعة (جزء عمّ افتراضيًا)، والمهام، وأيام مركز الترفيه، والمكافآت.')}</p>
    <button class="btn" type="submit">${L(`C’est parti${NB}!`, 'هيا بنا!')}</button></form>`,
    {lock: true},
  );
  ui.obDraft = null;
  obNote();
}
export function obNote() {
  const a = ($('#ob-start') || {}).value,
    b = ($('#ob-end') || {}).value,
    n = $('#ob-note');
  if (!n) return;
  if (!okISO(a) || !okISO(b) || b < a) {
    n.textContent = L(
      'Le dernier jour doit être après le premier.',
      'يجب أن يكون اليوم الأخير بعد اليوم الأول.',
    );
    return;
  }
  const r = recit(span(a, b));
  n.textContent = L(
    `Récitation prévue ${r.length > 1 ? 'le week-\u2060end du ' : 'le '}${dLow(r[0])}.`,
    `التسميع مقرّر يوم ${dLow(r[0])}.`,
  );
}
export function kidSheet(mode) {
  const s = mode === 'edit' ? st.s : {name: '', g: 'f', theme: 'rasp'};
  openSheet(`<h2 id="sht">${mode === 'add' ? L('Ajouter un enfant', 'إضافة طفل') : L('Modifier le profil', 'تعديل الملف')}</h2><form id="kf" data-mode="${mode}">${kidFields(s, 'kf')}
    ${mode === 'add' ? `<p class="note">${L(`Son programme (dates, sourates, tâches, jours de centre, récompenses) part de celui de ${esc(st.s.name.trim() || 'l’enfant actuel')}${NB}: vous l’ajusterez ensuite dans l’Espace parent.`, `يبدأ برنامجه (التواريخ، السور، المهام، أيام المركز، المكافآت) من برنامج ${esc(st.s.name.trim() || 'الطفل الحالي')}: يمكن تعديله لاحقًا في ركن الوالدين.`)}</p>` : ''}
    <button class="btn" type="submit">${mode === 'add' ? L('Créer le profil', 'إنشاء الملف') : L('Enregistrer', 'حفظ')}</button></form>`);
}
export function kidChooser() {
  openSheet(
    `<h2 id="sht">${L(`Qui es-tu${NB}?`, 'من أنت؟')}</h2><div class="kids">${store.kids.map(k => `<button class="kid${k.id === st.id ? ' on' : ''}" data-act="kid" data-id="${esc(k.id)}" style="--km:${kidColor(k)}"><span class="av">${esc(initial(k))}</span>${esc(kidName(k))}</button>`).join('')}</div>`,
  );
}
