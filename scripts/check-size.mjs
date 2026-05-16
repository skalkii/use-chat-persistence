import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;

const limits = [
  { file: "dist/index.mjs", maxGzipBytes: 3072, label: "main entry" },
  { file: "dist/adapters/indexed-db.mjs", maxGzipBytes: 1024, label: "indexed-db adapter" },
];

let failed = false;
for (const { file, maxGzipBytes, label } of limits) {
  const raw = readFileSync(join(root, file));
  const gz = gzipSync(raw).length;
  const status = gz <= maxGzipBytes ? "OK " : "FAIL";
  console.log(`${status}  ${label.padEnd(20)}  ${gz} B gzip  (raw ${raw.length} B, limit ${maxGzipBytes} B)`);
  if (gz > maxGzipBytes) failed = true;
}

process.exit(failed ? 1 : 0);
