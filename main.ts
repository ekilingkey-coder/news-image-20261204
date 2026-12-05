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
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIMIT_BYTES = 1024 * 1024;
const LIMIT_SIDE = 1024;
const SOURCE = new URL('./entry.png', import.meta.url);
const SOURCE_PATH = fileURLToPath(SOURCE);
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

/** The errno code a filesystem error carries, without pulling in Node's type declarations. */
function codeOf(error: unknown): string {
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : error instanceof Error ? error.message : String(error);
}

function digest(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

async function main(): Promise<void> {
  // Refuse to copy a file onto itself: that would truncate the plate before it was read.
  if (resolve(SOURCE_PATH) === resolve(TARGET)) {
    throw new Error('output path is the source path; refusing to overwrite the plate');
  }

  let bytes: Buffer;
  try {
    bytes = await readFile(SOURCE);
  } catch (error) {
    const reason = codeOf(error);
    throw new Error(`cannot read the plate at ${SOURCE_PATH} (${reason})`);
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
  try {
    await writeFile(temp, bytes);
    await rename(temp, TARGET);
  } catch (error) {
    const reason = codeOf(error);
    throw new Error(`cannot write ${TARGET} (${reason}); is ${OUTPUT_DIR} writable?`);
  }

  // Re-read what landed: the entry is only valid if the bytes on disk are the bytes reviewed,
  // and the file the gate will see still parses as a PNG inside the limits.
  const onDisk = await readFile(TARGET);
  if (!onDisk.equals(bytes)) {
    throw new Error('copy verification failed: output bytes differ from the plate');
  }
  const writtenDims = pngDimensions(onDisk);
  if (writtenDims === null || writtenDims.width !== dims.width || writtenDims.height !== dims.height) {
    throw new Error('copy verification failed: the output is not the same PNG');
  }

  const written = await stat(TARGET);
  console.log(
    `entry.png: ${writtenDims.width}x${writtenDims.height}, ${written.size} bytes -> ${TARGET}`,
  );
  console.log(`sha256 ${digest(bytes)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});