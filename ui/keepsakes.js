import { drawStill } from "../art/scene.js";

function download(blob, name) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(blob);
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportAlbums(rows) {
  const albums = rows
    .filter((r) => r.end !== null)
    .map(({ state, ...album }) => album);
  download(
    new Blob([JSON.stringify({ format: "vetvi-finished-1", albums })], {
      type: "application/json",
    }),
    "vetvi-albums.json",
  );
}
export async function importAlbums(file) {
  if (!file || file.size > 12_000_000)
    throw Error("Размер архива превышает 12 МБ.");
  const object = JSON.parse(await file.text());
  if (
    object?.format !== "vetvi-finished-1" ||
    !Array.isArray(object.albums) ||
    object.albums.length > 100
  )
    throw Error("Это не архив завершённых жизней.");
  const safeString = (v, length = 250) =>
    typeof v === "string" && v.length <= length;
  const checkNumber = (v) => typeof v === "number" && Number.isFinite(v);
  const result = [];
  for (const r of object.albums) {
    if (
      !r ||
      !safeString(r.id, 80) ||
      !/^[-0-9a-z]+$/i.test(r.id) ||
      !safeString(r.name, 100) ||
      !safeString(r.city ?? "", 150) ||
      !safeString(r.country, 3) ||
      ![
        r.year,
        r.end,
        r.age,
        r.seed,
        r.heirs,
        r.cash,
        r.salary,
        r.baseIncome,
        r.worldBelow,
        r.worldCount,
      ].every(checkNumber) ||
      r.end - r.year !== r.age ||
      r.age < 0 ||
      r.age > 110 ||
      !Array.isArray(r.album) ||
      r.album.length < 1 ||
      r.album.length > 1000 ||
      !Array.isArray(r.log) ||
      r.log.length > 6000 ||
      !Array.isArray(r.peers) ||
      r.peers.length !== 4 ||
      !Array.isArray(r.stars) ||
      !r.album.every(
        (f) =>
          f &&
          checkNumber(f.year) &&
          safeString(f.label) &&
          f.model &&
          checkNumber(f.model.age) &&
          checkNumber(f.model.seed) &&
          Array.isArray(f.model.companions) &&
          f.model.companions.length <= 8,
      ) ||
      !r.log.every(
        (l) =>
          l &&
          checkNumber(l.year) &&
          safeString(l.title) &&
          safeString(l.text, 4000),
      ) ||
      !r.peers.every((p) => p && checkNumber(p.age))
    )
      throw Error("В архиве обнаружена неполная запись.");
    result.push({ ...r, state: null, savedAt: Date.now() });
  }
  return result;
}
export function saveCard(r, i) {
  const frame = r.album[i];
  const shot = document.createElement("canvas");
  shot.width = 960;
  shot.height = 385;
  drawStill(shot, frame.model);
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 605;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#1b293c";
  ctx.fillRect(0, 0, 960, 605);
  ctx.drawImage(shot, 0, 0, 960, 385);
  ctx.fillStyle = "#efce94";
  ctx.font = "bold 21px monospace";
  ctx.fillText("ВЕТВИ  /  АЛЬБОМ ЖИЗНИ", 35, 434);
  ctx.fillStyle = "#f4f1e5";
  ctx.font = "bold 45px sans-serif";
  ctx.fillText(r.name, 35, 489, 885);
  ctx.font = "25px sans-serif";
  ctx.fillText(r.year + " — " + r.end + "   ·   " + r.city, 35, 535, 885);
  ctx.font = "19px sans-serif";
  ctx.fillStyle = "#b9d0cc";
  ctx.fillText(frame.year + "   " + frame.label, 35, 579, 875);
  canvas.toBlob((blob) => {
    if (blob) download(blob, "vetvi-" + r.id + ".png");
  }, "image/png");
}
