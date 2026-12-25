export const IDS = ['h', 'j', 'l', 'e', 'a'];
export const MAXT = 10;
export const MAXV = 60;
export const EN = [
  ['voc', 'Vocabulaire', 'المفردات'],
  ['gram', 'Grammaire', 'القواعد'],
  ['ecoute', 'Écoute', 'الاستماع'],
  ['lect', 'Lecture', 'القراءة'],
  ['oral', 'Parler', 'المحادثة'],
  ['jeux', 'Jeux', 'الألعاب'],
];
export const MINS = [10, 15, 20, 30];
export const TYPES = [
  ['n', 'Normal', 'عادي'],
  ['c', 'Centre', 'مركز'],
  ['d', 'Décalé', 'تأجيل'],
  ['r', 'Repos', 'راحة'],
];
export const IDEAS = [
  ['arabe', 'Langue arabe', 'اللغة العربية', 'arab', 'prune'],
  ['lecture', 'Lecture en français', 'القراءة بالفرنسية', 'book', 'indigo'],
  ['maths', 'Mathématiques', 'الرياضيات', 'calc', 'ambre'],
  ['tables', 'Tables de multiplication', 'جدول الضرب', 'calc', 'turq'],
  ['dictee', 'Dictée', 'الإملاء', 'e', 'lime'],
  ['sport', 'Sport', 'الرياضة', 'ball', 'turq'],
  ['ranger', 'Ranger ma chambre', 'ترتيب غرفتي', 'home', 'indigo'],
  ['aider', 'Aider à la maison', 'المساعدة في البيت', 'heart', 'lime'],
  ['priere', 'Prière', 'الصلاة', 'h', 'prune'],
];
/* Plans de vacances : au plus 12 par enfant ; langues dont on compte le temps passé. */
export const MAXP = 12;
export const LANGUES = ['en', 'fr', 'ar'];
/* Pièces d'or : 4 pièces valent 1 étoile ; on convertit par blocs de 4. */
export const PIECES_PAR_ETOILE = 4;
export const MAX_BA = 12;
/* Habitudes de chaque jour : au plus 8 au catalogue. */
export const MAX_HA = 8;
export const MAX_RW = 30;
/* Part des étoiles de malus réellement retirée : le parent choisit, 0 par défaut. */
export const COEFS_MALUS = [0, 0.5, 1];
/* Motifs de malus : au plus 12, pour toute la famille. */
export const MAX_MOTIFS = 12;
export const MAX_MOT = 100; // longueur du mot écrit avec une étoile bonus
export const MAX_MOTS = 10; // mots gardés par enfant
export const MAX_OBJ = 120; // longueur de « Mon objectif »
