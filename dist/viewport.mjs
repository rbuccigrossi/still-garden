// Some iPhone Home Screen apps reserve a status-bar-sized strip outside
// the page (WebKit #313800). Soften the seam, but never size the board to
// screen.height: controls must remain inside the viewport we actually get.
export function hasShortPortraitViewport(screenWidth, screenHeight, layoutHeight) {
  const missing = screenHeight - layoutHeight;
  return screenWidth <= 500 && screenWidth < screenHeight &&
    layoutHeight > 0 && missing >= 32 && missing <= 100;
}

if (typeof document !== 'undefined' && CSS.supports('-webkit-touch-callout', 'none')) {
  const portraitApp = matchMedia('(display-mode: standalone) and (orientation: portrait), (display-mode: fullscreen) and (orientation: portrait)');
  const root = document.documentElement;
  let pending = false;
  function update() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const view = window.visualViewport;
      const unzoomed = !view || Math.abs(view.scale - 1) < 0.01;
      const frameHeight = document.body.clientHeight;
      const visibleHeight = Math.min(frameHeight, window.innerHeight, view?.height ?? window.innerHeight);
      const short = portraitApp.matches && unzoomed &&
        hasShortPortraitViewport(screen.width, screen.height, visibleHeight);
      root.toggleAttribute('data-short-ios-viewport', short);
      if (short) root.style.setProperty('--ios-viewport-shortfall', (frameHeight - visibleHeight) + 'px');
      else root.style.removeProperty('--ios-viewport-shortfall');
    });
  }
  new ResizeObserver(update).observe(document.body);
  portraitApp.addEventListener('change', update);
  window.addEventListener('resize', update, {passive: true});
  window.addEventListener('pageshow', update);
  window.visualViewport?.addEventListener('resize', update);
  update();
}
