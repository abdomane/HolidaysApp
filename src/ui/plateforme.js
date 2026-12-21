/* Où tourne l’application : cadre, application installée. */
import {safely} from '../core/outils.js';

export const isFramed = () => safely(() => window.top !== window.self, true);
export const isApp = () =>
  safely(() => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, false);
