import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const outputDir = 'deploy/bluehost-app';
const files = [
  'app.js',
  'server.mjs',
  'package.json',
  'index.html',
  'offline.html',
  'manifest.webmanifest',
  'styles.css',
  'sw.js',
  'src',
  'assets',
];

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });

for (const file of files) {
  const target = join(outputDir, file);
  await mkdir(dirname(target), { recursive: true });
  await cp(file, target, { recursive: true });
}

await mkdir(join(outputDir, 'tmp'), { recursive: true });
console.log(`Bluehost app package copied to ${outputDir}/`);
