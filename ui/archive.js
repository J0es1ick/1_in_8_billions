const storeName = "chronicles",
  fallback = "vetvi.archive.v2";
let database;
function db() {
  if (!database)
    database = new Promise((resolve, reject) => {
      const req = indexedDB.open("vetvi-album", 1);
      req.onupgradeneeded = () =>
        req.result.createObjectStore(storeName, { keyPath: "id" });
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
  return database;
}
const readFallback = () => JSON.parse(localStorage.getItem(fallback) || "[]");
export async function putRecord(record) {
  try {
    const conn = await db();
    await new Promise((ok, bad) => {
      const tx = conn.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(record);
      tx.oncomplete = ok;
      tx.onerror = () => bad(tx.error);
      tx.onabort = () => bad(tx.error);
    });
  } catch {
    const rows = readFallback().filter((r) => r.id !== record.id);
    rows.push(record);
    localStorage.setItem(fallback, JSON.stringify(rows));
  }
}
export async function listRecords() {
  let rows = [];
  try {
    const conn = await db();
    rows = await new Promise((ok, bad) => {
      const q = conn.transaction(storeName).objectStore(storeName).getAll();
      q.onsuccess = () => ok(q.result);
      q.onerror = () => bad(q.error);
    });
  } catch {}
  let fallbackRows = [];
  try {
    fallbackRows = readFallback();
  } catch {}
  return [
    ...new Map([...rows, ...fallbackRows].map((r) => [r.id, r])).values(),
  ].sort((a, b) => b.savedAt - a.savedAt);
}
