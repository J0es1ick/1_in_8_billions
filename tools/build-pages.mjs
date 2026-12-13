import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(import.meta.url);
const root = dirname(dirname(script));

// Keep tools, tests, local saves and database files out of the public site.
export async function buildPages(directory) {
  const files = ["index.html"];
  for (const dir of ["art", "game", "ui", "data"]) {
    const entries = await readdir(join(root, dir), { withFileTypes: true });
    for (const file of entries) {
      if (file.isFile() && /^[\w-]+\.(js|css|svg)$/.test(file.name)) {
        files.push(dir + "/" + file.name);
      }
    }
  }

  // Never publish leftover files or erase an existing directory.
  await mkdir(directory, { recursive: true });
  if ((await readdir(directory)).length) {
    throw new Error("Choose an empty output directory: " + directory);
  }
  const worker = await readFile(join(root, "sw.js"), "utf8");
  const hash = createHash("sha256").update(worker);
  for (const name of files.sort()) {
    let source = await readFile(join(root, name), "utf8");
    if (name === "index.html") {
      source = source.replace('<html lang="ru">', '<html lang="ru" data-hosting="static">');
    }
    hash.update(name).update("\0").update(source).update("\0");
    const target = join(directory, name);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, source);
  }
  const version = hash.digest("hex").slice(0, 16);
  const output = worker.replace(/^const VERSION = "[^"]+";/m, `const VERSION = "${version}";`);
  if (output === worker) throw new Error("Missing service worker version");
  await writeFile(join(directory, "sw.js"), output);
  return version;
}

if (process.argv[1] === script) {
  const directory = resolve(process.argv[2] ?? "_site");
  const version = await buildPages(directory);
  console.log(`Built GitHub Pages site ${version} in ${directory}`);
}
