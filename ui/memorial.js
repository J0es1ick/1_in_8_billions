const cache = "vetvi.memorial.v1",
  vkey = "vetvi.memorial.visitor",
  ckey = "vetvi.memorial.candles";
let remote = false;
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
const localRows = () => read(cache, []);
async function request(path, body) {
  const response = await fetch(
    new URL("./api/memorial" + path, document.baseURI),
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(4000),
        }
      : { cache: "no-store", signal: AbortSignal.timeout(4000) },
  );
  if (
    !response.ok ||
    !response.headers.get("Content-Type")?.includes("application/json")
  )
    throw Error("offline");
  return response.json();
}
export async function memorialBook() {
  let entries = [];
  remote = false;
  if (document.documentElement.dataset.hosting !== "static") {
    try {
      entries = await request("");
      remote = true;
    } catch {
      // The local server may be offline. Browser entries remain available.
    }
  }
  return {
    shared: remote,
    entries: [
      ...new Map([...localRows(), ...entries].map((r) => [r.id, r])).values(),
    ].sort((a, b) => b.ended - a.ended),
  };
}
export async function addMemorial(r, note) {
  const entry = {
    id: r.id,
    name: r.name,
    city: r.city ?? "",
    born: r.year,
    ended: r.end,
    note: note.slice(0, 240),
    candles: 0,
  };
  if (remote) await request("", entry);
  const rows = localRows();
  if (!rows.some((x) => x.id === r.id)) {
    rows.push(entry);
    localStorage.setItem(cache, JSON.stringify(rows));
  }
}
export async function lightCandle(id) {
  const stamps = read(ckey, []);
  if (stamps.includes(id)) return false;
  let visitor = localStorage.getItem(vkey);
  if (!visitor) {
    visitor = crypto.randomUUID();
    localStorage.setItem(vkey, visitor);
  }
  if (remote) await request("/candle", { id, visitor });
  const rows = localRows();
  const row = rows.find((r) => r.id === id);
  if (row) {
    row.candles++;
    localStorage.setItem(cache, JSON.stringify(rows));
  }
  localStorage.setItem(ckey, JSON.stringify([...stamps, id]));
  return true;
}
