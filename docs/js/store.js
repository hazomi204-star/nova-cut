// Local persistence only: everything lives in this browser's IndexedDB.
let dbPromise;
function db() {
  return dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('novacut', 1);
    req.onupgradeneeded = () => { req.result.createObjectStore('media', { keyPath: 'id' }); req.result.createObjectStore('project'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function run(store, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
export const saveMedia = (m) => run('media', 'readwrite', (s) => s.put(m));
export const allMedia = () => run('media', 'readonly', (s) => s.getAll());
export const saveProject = (p) => run('project', 'readwrite', (s) => s.put(p, 'current'));
export const loadProject = () => run('project', 'readonly', (s) => s.get('current'));
export async function clearAll() {
  await run('media', 'readwrite', (s) => s.clear());
  await run('project', 'readwrite', (s) => s.clear());
}
