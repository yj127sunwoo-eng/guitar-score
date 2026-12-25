/* Firebase: Google sign-in and songs shared between devices. The config is public by design;
   access is limited by the Firestore rules. Songs stored in this browser are copied up, never deleted. */
const FIREBASE = {
  apiKey: 'AIzaSyCW1MEV_NTtp29HbKOV74Ygy_3p2k3XYzM',
  authDomain: 'guitar-score.firebaseapp.com',
  projectId: 'guitar-score',
  storageBucket: 'guitar-score.firebasestorage.app',
  messagingSenderId: '1057164831307',
  appId: '1:1057164831307:web:c72bf495a7f51ccce7bbce'
};
const CHUNK = 900000; /* a Firestore document holds at most 1 MiB, so photos are split */

function firebaseStore(uid) {
  const fs = firebase.firestore(), root = fs.collection('users').doc(uid);
  const songDoc = id => root.collection('songs').doc(id), fileDoc = id => root.collection('files').doc(id);
  const urls = new Map();
  /* offline, Firestore keeps the write and sends it later, so do not wait for the server */
  const sent = p => navigator.onLine ? p : (p.catch(() => {}), Promise.resolve());
  async function putFile(id, blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer()), n = Math.ceil(bytes.length / CHUNK);
    for (let i = 0; i < n; i++) await sent(fileDoc(id).collection('chunks').doc(String(i))
      .set({ data: firebase.firestore.Blob.fromUint8Array(bytes.subarray(i * CHUNK, (i + 1) * CHUNK)) }));
    await sent(fileDoc(id).set({ type: blob.type || 'image/jpeg', n }));
    urls.set(id, URL.createObjectURL(blob));
  }
  async function loadFile(id) {
    if (urls.has(id)) return;
    const info = (await fileDoc(id).get()).data();
    if (!info) return;
    const parts = await Promise.all([...Array(info.n).keys()].map(async i =>
      (await fileDoc(id).collection('chunks').doc(String(i)).get()).data().data.toUint8Array()));
    urls.set(id, URL.createObjectURL(new Blob(parts, { type: info.type })));
  }
  async function dropFile(id) {
    const info = (await fileDoc(id).get()).data();
    for (let i = 0; i < (info?.n ?? 0); i++) await sent(fileDoc(id).collection('chunks').doc(String(i)).delete());
    await sent(fileDoc(id).delete());
  }
  let stop = null, latest = 0;
  return {
    watch(cb, fail) {
      stop = songDoc('_').parent.onSnapshot(async snap => {
        const turn = ++latest, list = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        await Promise.all(list.flatMap(s => s.pages).map(p => loadFile(p).catch(() => {})));
        if (turn === latest) cb(list);
      }, fail);
    },
    stop() { latest++; stop?.(); },
    put(id, data) { return sent(songDoc(id).set(data)); },
    async remove(song) {
      await sent(songDoc(song.id).delete());
      for (const p of song.pages) await dropFile(p).catch(() => {});
    },
    async upload(blob) { const id = crypto.randomUUID(); await putFile(id, blob); return id; },
    drop(id) { return dropFile(id).catch(() => {}); },
    url: id => urls.get(id) || '',
    /* copy each song of this browser up once: never overwrite, and do not bring back a deleted one */
    async copyFrom(local) {
      const key = 'guitar-copied-' + uid, done = new Set(JSON.parse(localStorage.getItem(key) || '[]'));
      let count = 0;
      for (const { id, ...song } of await local.all()) {
        if (done.has(id)) continue;
        if (!(await songDoc(id).get({ source: 'server' })).exists) {
          for (const p of song.pages) {
            const blob = await local.file(p);
            if (!blob) throw new Error('사진을 읽지 못했습니다');
            await putFile(p, blob);
          }
          await songDoc(id).set(song);
          count++;
        }
        done.add(id);
        localStorage.setItem(key, JSON.stringify([...done]));
      }
      return count;
    }
  };
}

/* Shows the sign-in button and tells the app which user is signed in (null = none). */
function watchLogin(onChange, say) {
  if (!window.firebase?.auth) return onChange(null);
  firebase.initializeApp(FIREBASE);
  firebase.firestore().enablePersistence({ synchronizeTabs: true }).catch(() => {});
  const auth = firebase.auth(), btn = el('button', { id: 'login', textContent: '구글 로그인' });
  $('addBtn').before(btn);
  btn.onclick = () => {
    if (auth.currentUser) return auth.signOut();
    auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())
      .catch(e => say('로그인하지 못했습니다. (' + (e.code || e.message) + ')'));
  };
  auth.onAuthStateChanged(user => { btn.textContent = user ? '로그아웃' : '구글 로그인'; onChange(user); });
}
