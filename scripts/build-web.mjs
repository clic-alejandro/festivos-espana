import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const outputDir = 'www';
const files = [
  'index.html',
  'offline.html',
  'manifest.webmanifest',
  'styles.css',
  'sw.js',
  'src',
  'assets',
  'deploy/apache/.htaccess',
];

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });

for (const file of files) {
  const target = file === 'deploy/apache/.htaccess' ? join(outputDir, '.htaccess') : join(outputDir, file);
  await mkdir(dirname(target), { recursive: true });
  await cp(file, target, { recursive: true });
}

console.log(`Web assets copied to ${outputDir}/`);
