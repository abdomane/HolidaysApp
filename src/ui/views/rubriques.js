/* Les rubriques d'un enfant : mêmes noms, même ordre et mêmes dessins sur la tablette et sur le téléphone du parent. */
import {L} from '../../i18n/langue.js';

export const RUBRIQUES_ENFANT = {
  plans: {ic: 'cal', nom: () => L('Plans et programme', 'الخطط والبرنامج')},
  recompenses: {ic: 'gift', nom: () => L('Récompenses', 'المكافآت')},
  habitudes: {ic: 'check', nom: () => L('Habitudes', 'العادات')},
  actions: {ic: 'heart', nom: () => L('Bonnes actions', 'الأعمال الطيبة')},
  defis: {ic: 'trophy', nom: () => L('Malus et défis', 'الخصومات والتحديات')},
  bilan: {ic: 'book', nom: () => L('Bilan', 'الحصيلة')},
};

export const RUBRIQUES_TELEPHONE = {
  jour: {ic: 'flower', nom: () => L('Aujourd’hui', 'اليوم')},
  ...RUBRIQUES_ENFANT,
};
