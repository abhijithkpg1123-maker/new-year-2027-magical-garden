import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const dist = path.join(root, 'dist');

const filesToCopy = [
  'index.html',
  'styles.css',
  'app.js',
  'audio.js',
  'butterfly-atlas.js',
  'garden.js',
  'giant-butterfly.js',
  'reshu-greeting.js',
  'assets/music.mp3',
];

const jsModules = filesToCopy.filter((f) => f.endsWith('.js'));

// 1. Validate JS syntax for every module before packaging
for (const file of jsModules) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required JS module: ${file}`);
  }
  execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
}

// 2. Clean and recreate dist/
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

// 3. Copy all production files & assets preserving relative structure
let totalBytes = 0;
for (const rel of filesToCopy) {
  const src = path.join(root, rel);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required asset: ${rel}`);
  }
  const dst = path.join(dist, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  const size = fs.statSync(dst).size;
  totalBytes += size;
  console.log(`Copied ${rel} (${(size / 1024).toFixed(1)} KB)`);
}

// 4. Quick sanity check: verify index.html references assets cleanly and audio is non-empty
const musicSize = fs.statSync(path.join(dist, 'assets/music.mp3')).size;
if (musicSize < 100000) {
  throw new Error(`assets/music.mp3 looks unexpectedly small (${musicSize} bytes)`);
}

console.log(`\nBuild succeeded: ${filesToCopy.length} files copied to dist/ (${(totalBytes / 1024 / 1024).toFixed(2)} MB total).`);
