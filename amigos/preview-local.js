/* Esta vista solo cambia la fecha en localhost; el sitio público permanece cerrado. */
if (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('vista-previa') === '1') {
  window.NAVIDAD_AMIGOS.unlockAt = '2000-12-25T00:00:00-05:00';
}
