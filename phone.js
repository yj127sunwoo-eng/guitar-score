/* extras for the installable phone version: offline use, install button */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  $('install').hidden = false;
  $('install').onclick = async () => { $('install').hidden = true; await e.prompt(); };
});
addEventListener('appinstalled', () => { $('install').hidden = true; });
