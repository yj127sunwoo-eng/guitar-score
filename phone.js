/* extras for the installable phone version: offline use, install button, loading a song file */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  $('install').hidden = false;
  $('install').onclick = async () => { $('install').hidden = true; await e.prompt(); };
});
addEventListener('appinstalled', () => { $('install').hidden = true; });

const picker = el('input', { type: 'file', hidden: true }) /* no accept filter: some phones grey out .json files */;
const loadBtn = el('button', { textContent: '곡 파일 불러오기', onclick: () => picker.click() });
$('addBtn').before(loadBtn, picker);

picker.onchange = async () => {
  const file = picker.files[0];
  picker.value = '';
  if (!file || !store) return;
  $('status').textContent = '곡을 불러오는 중입니다.';
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'guitar-score' || !Array.isArray(data.songs)) throw new Error('not a song file');
    for (const { id, pages = [], ...song } of data.songs) {
      const old = songs.find(s => s.id === id), ids = [];
      for (const url of pages) {
        if (!url.startsWith('data:image/')) throw new Error('bad page');
        ids.push(await store.upload(await (await fetch(url)).blob()));
      }
      await store.put(id, { ...song, pages: ids });
      for (const p of old?.pages ?? []) await store.drop(p);
    }
    $('status').textContent = data.songs.length + '곡을 불러왔습니다.';
  } catch (e) {
    $('status').textContent = '불러오지 못했습니다. 악보편집기에서 만든 곡 파일인지 확인해 주세요. (' + (e.message || e.name) + ')';
  }
};
