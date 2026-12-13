import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { buildPages } from "../tools/build-pages.mjs";

async function staging(t) {
  const dir = await mkdtemp(join(tmpdir(), "vetvi-pages-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

test("the published game and all offline resources resolve under a project URL", async (t) => {
  const site = await staging(t);
  const version = await buildPages(site);
  const base = new URL("https://example.github.io/1_in_8_billions/");
  const files = new Set();
  for (const entry of await readdir(site, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name).slice(site.length + 1).replaceAll("\\", "/");
    assert.match(path, /^(index\.html|sw\.js|(art|data|game|ui)\/[\w-]+\.(js|css|svg))$/);
    files.add(new URL(path, base).href);
  }
  const page = await readFile(join(site, "index.html"), "utf8");
  assert.match(page, /data-hosting="static"/);
  for (const [, path] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(files.has(new URL(path, base).href), path);
  }
  for (const href of files) {
    if (!href.endsWith(".js")) continue;
    const body = await readFile(join(site, href.slice(base.href.length)), "utf8");
    for (const [, path] of body.matchAll(/(?:from\s+|import\s*\(?\s*)["'](\.[^"']+)["']/g)) {
      assert.ok(files.has(new URL(path, href).href), href + " imports " + path);
    }
  }

  const worker = new URL("sw.js", base);
  const source = await readFile(join(site, "sw.js"), "utf8");
  const handlers = {};
  const deleted = [];
  const { known, CACHE, PREFIX } = runInNewContext(source + "\n({known, CACHE, PREFIX})", {
    URL,
    self: {
      location: worker,
      addEventListener(type, fn) { handlers[type] = fn; },
      clients: { claim() {} },
    },
    caches: {
      keys: async () => [CACHE, PREFIX + "old", "vetvi-offline-/another/:old"],
      delete: async (key) => deleted.push(key),
    },
  });
  assert.equal(CACHE, "vetvi-offline-/1_in_8_billions/:" + version);
  files.delete(worker.href);
  files.add(base.href);
  assert.deepEqual(new Set(known), files);
  await handlers.activate({ waitUntil: (promise) => promise });
  assert.deepEqual(deleted, [PREFIX + "old"]);
});

test("Pages builds refuse to overwrite or publish an existing directory", async (t) => {
  const site = await staging(t);
  const privateFile = join(site, "memorial.sqlite");
  await writeFile(privateFile, "local");
  await assert.rejects(buildPages(site), /empty output directory/);
  assert.equal(await readFile(privateFile, "utf8"), "local");
});
