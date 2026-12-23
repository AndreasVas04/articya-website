/* ArtiCYa v2: from one page to the next (v2.css, "from one page to the next"). In the head of every page, before anything is drawn. The page that is
 * left falls only when a link has been pressed: on the way back, and under a finger that swipes back, the browser has its own way. */
addEventListener('click', function (e) { try { if (e.target.closest && e.target.closest('a[href^="/v2/"]')) sessionStorage.setItem('v2-on', Date.now()); } catch (x) {} }, true);
addEventListener('pagereveal', function (e) { var on = 0; try { on = +sessionStorage.getItem('v2-on'); sessionStorage.removeItem('v2-on'); } catch (x) {} var t = e.viewTransition; if (t) t.ready.catch(function () {}); if (t && !(Date.now() - on < 9000)) t.skipTransition(); });
/* On a phone a page that is one screen stays where it is under the finger. All it has to scroll is what the browser's own bars cover, and going by
 * that much took the menu up with it. (Pulled down it is still the browser's, to load it again; two fingers, a page in another size and a page
 * that is really longer than the window, as FAQ, are too.) */
if (!/\/faq\//.test(location.pathname)) (function () {
  var from = null;
  addEventListener('touchstart', function (e) { from = e.touches.length === 1 && document.scrollingElement.scrollHeight - innerHeight < 220 ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', function (e) { if (from !== null && e.touches.length === 1 && e.cancelable && !(window.visualViewport && visualViewport.scale > 1.01) && e.touches[0].clientY <= from + 1) e.preventDefault(); }, { passive: false });
})();
