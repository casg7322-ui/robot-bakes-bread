// Red-Carpet Debut for a Very Crooked Loaf
//
// One 1024x1024 frame, no words: a tiny flour-dusted kitchen robot in
// a bow tie struts down a red carpet between gold stanchions, camera
// flashes popping, holding overhead an enormous sourdough that rose
// hilariously lopsided -- one side a round golden dome with a tall
// crust ear, the other side drooping away thin and pointy. Flour
// footprints trail behind it on the carpet. It baked one crooked
// loaf and is giving that loaf a celebrity premiere.
//
// The picture ships beside this program as robot.png. This program
// validates the shipped PNG (signature, IHDR dimensions, chunk walk,
// size gate) and copies it, byte for byte, to
// $MAKEFUN_OUTPUT_DIR/entry.png. It writes nowhere else -- the
// grader mounts the repository read-only, so a stray write to the
// working directory would crash the run. No network, no clock, no
// randomness: two runs produce byte-identical output.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;
const MAX_BYTES = 1024 * 1024; // stay inside the 1 MiB image gate
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function fail(message: string): never {
  console.error(`entry: ${message}`);
  process.exit(1);
}

// Resolve the shipped picture relative to this file, never relative
// to wherever the caller happens to be standing, so the run works
// from any working directory.
function shippedPngPath(): string {
  const besideProgram = join(dirname(fileURLToPath(import.meta.url)), "robot.png");
  if (existsSync(besideProgram)) return besideProgram;
  return fail("robot.png not found beside main.ts");
}

// Walk the PNG chunk list so a truncated or mislabelled file fails
// loudly here instead of reaching the judge as a broken image.
function validatePng(png: Buffer): void {
  if (png.length > MAX_BYTES) {
    fail(`robot.png is ${png.length} bytes, over the 1 MiB gate`);
  }
  if (png.length < PNG_SIGNATURE.length + 8) {
    fail(`robot.png is only ${png.length} bytes, too small to be a PNG`);
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (png[i] !== PNG_SIGNATURE[i]) fail("robot.png lacks the PNG signature");
  }
  let offset = PNG_SIGNATURE.length;
  let sawHeader = false;
  let sawEnd = false;
  while (offset + 8 <= png.length) {
    const chunkLength = png.readUInt32BE(offset);
    const chunkType = png.toString("ascii", offset + 4, offset + 8);
    if (offset + 12 + chunkLength > png.length) {
      fail(`robot.png chunk ${chunkType} runs past the end of the file`);
    }
    if (chunkType === "IHDR") {
      const width = png.readUInt32BE(offset + 8);
      const height = png.readUInt32BE(offset + 12);
      if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
        fail(`robot.png is ${width}x${height}, expected 1024x1024`);
      }
      sawHeader = true;
    }
    offset += 12 + chunkLength;
    if (chunkType === "IEND") {
      sawEnd = true;
      break;
    }
  }
  if (!sawHeader) fail("robot.png has no IHDR chunk");
  if (!sawEnd) fail("robot.png has no IEND chunk");
}

function main(): void {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outputDir) fail("MAKEFUN_OUTPUT_DIR is not set");
  const png = readFileSync(shippedPngPath());
  validatePng(png);
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "entry.png"), png);
  console.log(`entry.png written (${png.length} bytes, 1024x1024, red-carpet debut)`);
}

main();
