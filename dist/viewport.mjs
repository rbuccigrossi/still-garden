// Some iPhone Home Screen apps reserve a status-bar-sized strip outside
// the page (WebKit #313800). Soften the seam, but never size the board to
// screen.height: controls must remain inside the viewport we actually get.
export function hasShortPortraitViewport(screenWidth, screenHeight, layoutHeight) {
  const missing = screenHeight - layoutHeight;
  return screenWidth <= 500 && screenWidth < screenHeight &&
    layoutHeight > 0 && missing >= 32 && missing <= 100;
}

if (typeof document !== 'undefined' && CSS.supports('-webkit-touch-callout', 'none')) {
  const portraitApp = matchMedia('(display-mode: standalone) and (orientation: portrait)');
  const root = document.documentElement;
  let pending = false;
  function update() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      root.toggleAttribute('data-short-ios-viewport', portraitApp.matches &&
        hasShortPortraitViewport(screen.width, screen.height, document.body.clientHeight));
    });
  }
  new ResizeObserver(update).observe(document.body);
  portraitApp.addEventListener('change', update);
  window.addEventListener('resize', update, {passive: true});
  window.addEventListener('pageshow', update);
  update();
}
