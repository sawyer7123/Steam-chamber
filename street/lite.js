// The light version: same colours and lamps, without the fine grain, cracks and streaks. A device that can't keep up switches itself over and remembers it for a week.
// ?look=light or ?look=full in the address picks one by hand. Off the page's own thread (works.js) the page says which one it is.
const LK = 'pcw-light',
  asked = new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('look'),
  told = () => {
    try {
      return Date.now() - (+localStorage.getItem(LK) || 0) < 6048e5;
    } catch {
      return false;
    }
  };
export const full = asked === 'full'; // never by itself
export const lite = { value: asked === 'light' || (!full && told()) ? 1 : 0 };
export function keepLight() {
  lite.value = 1;
  try {
    localStorage.setItem(LK, Date.now());
  } catch {
    /* private window: it works it out again next time */
  }
}
