/* ArtiCYa v2: one scroll is one step, on whatever it is made. As home's film takes them (film.js), for a page that goes from one stop
 * to the next in the same way (about/about.js).
 *
 *   steps({ can, step, resting })
 *     can(dir)    whether there is a step that way (1 on, -1 back): where there is none the browser keeps its scroll
 *     step(dir)   it is taken
 *     resting()   nothing moves
 *
 * A step is taken once, at once, and the rest of the same scroll is not another. On a wheel a new scroll is one that starts after a pause,
 * or a push inside the momentum of the last (its steps grow again after they had died down), or a wheel still being turned as hard over half
 * a second later; on a finger it is the finger put down again; on a key each press.
 */
export default function steps({ can, step, resting }) {
  const zoomed = () => window.visualViewport && window.visualViewport.scale > 1.01;   // pinched in: a scroll pans
  let wAt = -1e9, wLast = -1e9, wPeak = 0, wLow = 0, wRise = 0, wDir = 0, wSum = 0, wDone = false, touchY = null, touchDir = 0;
  const push = (dir) => { if (can(dir)) step(dir); };
  window.addEventListener('wheel', (ev) => {
    if (ev.ctrlKey || zoomed()) return;                     // ctrl and a wheel is the browser's zoom
    const now = ev.timeStamp, dy = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaMode === 2 ? ev.deltaY * window.innerHeight : ev.deltaY, a = Math.abs(dy), dir = Math.sign(dy);
    if (!a || Math.abs(ev.deltaX) > a) return;
    const gap = now - wAt; wAt = now;
    if (resting() && !can(dir)) { wDir = dir; return; }
    if (ev.cancelable) ev.preventDefault();
    // how hard it is turned, in px a sixtieth of a second: a page that was busy is handed several of a trackpad's steps as one
    const notch = ev.deltaMode === 1 || (a >= 40 && Math.abs(ev.wheelDeltaY || 0) >= 120 && ev.wheelDeltaY % 120 === 0), turned = dir !== wDir, hard = notch || gap < 24 ? a : a * 16 / Math.min(gap, 900);
    if (gap > 170 || turned) { wSum = wPeak = wLow = wRise = 0; wDone = false; }
    wDir = dir;
    const free = turned || resting() || now - wLast > (notch ? 600 : 300), take = () => { wLast = now; wDone = true; wPeak = hard; wLow = wRise = 0; push(dir); };
    if (!wDone) { wSum += a; wPeak = Math.max(wPeak, hard); if (wSum > 3 && free) take(); return; }
    if (!wLow) { wPeak = Math.max(wPeak, hard); if (hard < .6 * wPeak) wLow = hard; }        // it grows, then it dies away
    else { wLow = Math.min(wLow, hard); wRise = hard > Math.max(12, 2.2 * wLow) ? wRise + 1 : 0; }
    if ((wRise > 1 && free) || (!wLow && hard >= .8 * wPeak && now - wLast > 620)) take();
  }, { passive: false });
  window.addEventListener('touchstart', (ev) => { touchY = ev.touches.length === 1 ? ev.touches[0].clientY : null; touchDir = 0; }, { passive: true });
  window.addEventListener('touchmove', (ev) => {
    if (touchY == null || ev.touches.length !== 1 || zoomed() || (window.isPicking && window.isPicking())) return;      // (isPicking: pages.js)
    const y = ev.touches[0].clientY, dy = touchY - y, dir = dy > 6 ? 1 : dy < -6 ? -1 : 0, to = dir || Math.sign(dy);   // up the screen: on
    if (!to || (!touchDir && !can(to))) return;
    if (ev.cancelable) ev.preventDefault();                 // (no rubber band and no pull to refresh)
    if (dir && dir !== touchDir) { push(dir); touchDir = dir; touchY = y; } else if (dir) touchY = y;
  }, { passive: false });
  window.addEventListener('keydown', (ev) => {
    const el = ev.target;
    if (ev.altKey || ev.ctrlKey || ev.metaKey || (ev.shiftKey && ev.key.startsWith('Arrow')) || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))) return;
    const down = ['ArrowDown', 'PageDown', 'End'].includes(ev.key) || (ev.key === ' ' && !ev.shiftKey && !(el && /^(A|BUTTON|SUMMARY)$/.test(el.tagName))), up = ['ArrowUp', 'PageUp', 'Home'].includes(ev.key) || (ev.key === ' ' && ev.shiftKey), dir = down ? 1 : up ? -1 : 0;
    if (!dir || !can(dir)) return;
    ev.preventDefault(); if (!ev.repeat || resting()) step(dir);
  });
}
