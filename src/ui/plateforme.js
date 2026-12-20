/* Où tourne l’application : cadre, application installée. */

export const isFramed = () => {
  try {
    return window.top !== window.self;
  } catch (e) {
    return true;
  }
};
export const isApp = () => {
  try {
    return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  } catch (e) {
    return false;
  }
};
