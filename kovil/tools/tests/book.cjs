// Three visits in the diary, one with a photo, before the page opens: p.addInitScript(require('./book.cjs'))
module.exports = () => {
  let r; try { r = indexedDB.open('kovil-thunai', 1); } catch { return; }
  r.onupgradeneeded = () => { r.result.createObjectStore('visits', { keyPath: 'id' }); r.result.createObjectStore('photos'); };
  r.onsuccess = () => {
    const b = Uint8Array.from(atob('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z'), c => c.charCodeAt(0)).buffer;
    const t = r.result.transaction(['visits', 'photos'], 'readwrite'), V = t.objectStore('visits'), n = 'அமைதியான காலை. A quiet morning.';
    V.put({ id: 'seed001', t: 'vaitheeswaran', o: '', d: '2026-10-02', n, at: 1, p: [{ k: 'seed00p', w: 4, h: 3, s: b }] }); V.put({ id: 'seed002', t: 'chidambaram', o: '', d: '2026-02-11', n: '', at: 2, p: [] }); V.put({ id: 'seed003', t: '', o: 'அய்யனார் கோயில்', d: '2025-12-15', n, at: 3, p: [] });
    t.objectStore('photos').put(b, 'seed00p'); t.oncomplete = () => r.result.close();
  };
};
