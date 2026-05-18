import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));

test('manifest contains required installability fields', () => {
  assert.equal(manifest.name, 'Festivos España');
  assert.ok(manifest.short_name);
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.prefer_related_applications, false);
});

test('manifest declares required icon sizes and maskable icon', () => {
  const sizes = manifest.icons.map((icon) => icon.sizes);
  assert.ok(sizes.includes('192x192'));
  assert.ok(sizes.includes('512x512'));
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
});

test('PWA shell assets exist', async () => {
  await Promise.all([
    access(new URL('../sw.js', import.meta.url)),
    access(new URL('../offline.html', import.meta.url)),
    access(new URL('../assets/app-icon-192.png', import.meta.url)),
    access(new URL('../assets/app-icon-512.png', import.meta.url)),
    access(new URL('../assets/app-icon-maskable-512.png', import.meta.url)),
    access(new URL('../assets/apple-touch-icon.png', import.meta.url)),
  ]);
});
