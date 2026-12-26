/* État de l’écran : ce qui n’est pas enregistré. */
import {today} from '../core/dates.js';

export const ui = {
  view: 'aujourdhui',
  plOuvert: false, // planning de la sourate déplié
  tr: '', // onglet de l'écran Résultats
  day: today(),
  lastToday: today(),
  unlocked: false,
  hEdit: null,
  hVal: 0,
  anim: null,
  prev: null,
  ouv: {cle: '', ids: new Set()}, // missions faites laissées dépliées, pour cet enfant et ce jour
  hiddenAt: 0,
  lDraft: '',
  lastStars: null,
  sheet: null,
  gate: null,
  pickOpen: false,
  reste: '',
  gains: '',
  rgA: 112,
  rgB: 114,
  pr: '',
  pend: null,
  thTouched: false,
  obDraft: null,
  df: null,
  mk: '',
  mtOpen: false,
  fbUrl: '',
  fbJoin: '',
  rlCode: '',
  rlK: null,
  rlErr: '',
  rlOn: false,
  apercu: null, // applique la modification montrée dans l'aperçu « avant → après »
  fa: null, // le téléphone du parent : {email, erreur, occupe, lu, luLe, envois, ou}, ou {page} (lien par e-mail)
  lien: null, // ce lien : {lien, email, raison}
  join: null,
  newPrize: null,
  later: false,
  pendBk: null,
};
