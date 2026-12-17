/* Vista de prueba: solo en el servidor local de VS Code, nunca en GitHub Pages. */
(() => {
  'use strict';
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  const params = new URLSearchParams(location.search);
  if (params.get('vista-previa') !== '1' || !window.NAVIDAD) return;

  window.NAVIDAD.unlockAt = '2000-12-25T00:00:00-05:00';
  const stage = params.get('etapa') || 'inicio';
  const presets = {
    inicio: {pathIndex: 0, opened: [], favorites: [], maxChapter: 0},
    camino: {pathIndex: 0, opened: [], favorites: [], maxChapter: 1},
    galaxia: {pathIndex: 5, opened: [], favorites: [], maxChapter: 1},
    arbol: {pathIndex: 5, opened: [], favorites: [], maxChapter: 2},
    final: {pathIndex: 5, opened: Array.from({length: 20}, (_, i) => i), favorites: [], maxChapter: 3}
  };
  if (!Object.hasOwn(presets, stage)) return;
  try { sessionStorage.setItem('navidad-progress', JSON.stringify(presets[stage])); } catch {}
  // El guardián muestra la introducción primero; después entramos a la etapa elegida.
  if (stage !== 'inicio') setTimeout(() => { location.hash = stage === 'galaxia' ? 'camino' : stage; }, 0);
})();
