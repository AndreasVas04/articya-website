/* ArtiCYa v2: from one page to the next (v2.css, "from one page to the next"). In the head of every page, before anything is drawn. The page that is
 * left falls only when a link has been pressed: on the way back, and under a finger that swipes back, the browser has its own way. */
addEventListener('click', function (e) { try { if (e.target.closest && e.target.closest('a[href^="/v2/"]')) sessionStorage.setItem('v2-on', Date.now()); } catch (x) {} }, true);
addEventListener('pagereveal', function (e) { var on = 0; try { on = +sessionStorage.getItem('v2-on'); sessionStorage.removeItem('v2-on'); } catch (x) {} var t = e.viewTransition; if (t) t.ready.catch(function () {}); if (t && !(Date.now() - on < 9000)) t.skipTransition(); });
