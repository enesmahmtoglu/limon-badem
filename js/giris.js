// Giriş: WebGL varsa 3D deneyimi, yoksa (ya da ?yedek) sade 2D sayfayı yükler.
function webglVar() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

if (new URLSearchParams(location.search).has('yedek') || !webglVar()) {
  import('./yedek.js').then((m) => m.renderYedek());
} else {
  import('./main.js').catch((e) => { console.error(e); import('./yedek.js').then((m) => m.renderYedek()); });
}
