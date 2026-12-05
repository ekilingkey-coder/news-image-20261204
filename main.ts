// news-image-20261204 — entry program (Node 22, standard library only).
//
// The plate is the repository's entry.png: a 1024x1024 poster built from src/index.html and
// rendered with headless Chromium at build time. This program copies that one file to
// /output/entry.png, so the graded artefact is exactly the bytes reviewed here.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Deterministic by construction: one fixed input, one fixed output, no clock, randomness or
// environment-dependent content, so two runs produce identical bytes.

import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const LIMIT_BYTES = 1024 * 1024;
const LIMIT_SIDE = 1024;
const SOURCE = new URL('./entry.png', import.meta.url);
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const TARGET = join(OUTPUT_DIR, 'entry.png');

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Width and height from a PNG's IHDR, or null when the bytes are not a PNG. */
function pngDimensions(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  if (!PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)) return null;
  if (bytes.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function digest(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

async function main(): Promise<void> {
  let bytes: Buffer;
  try {
    bytes = await readFile(SOURCE);
  } catch {
    throw new Error(`cannot read the plate at ${SOURCE.pathname}`);
  }

  if (bytes.length > LIMIT_BYTES) {
    throw new Error(`entry.png is ${bytes.length} bytes, over the ${LIMIT_BYTES}-byte cap`);
  }
  const dims = pngDimensions(bytes);
  if (dims === null) {
    throw new Error('entry.png is not a PNG with a readable IHDR');
  }
  if (dims.width > LIMIT_SIDE || dims.height > LIMIT_SIDE) {
    throw new Error(`entry.png is ${dims.width}x${dims.height}, past the ${LIMIT_SIDE}px cap`);
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  const temp = join(OUTPUT_DIR, `.entry-${process.pid}.png`);
  await writeFile(temp, bytes);
  await rename(temp, TARGET);

  // Re-read what landed: the entry is only valid if the bytes on disk are the bytes reviewed.
  const onDisk = await readFile(TARGET);
  if (!onDisk.equals(bytes)) {
    throw new Error('copy verification failed: output bytes differ from the plate');
  }

  const written = await stat(TARGET);
  console.log(
    `entry.png: ${dims.width}x${dims.height}, ${written.size} bytes -> ${TARGET}`,
  );
  console.log(`sha256 ${digest(bytes)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});