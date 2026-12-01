import {execFile} from 'node:child_process';
import {copyFile, mkdir, readFile, rename, stat, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {promisify} from 'node:util';

const run = promisify(execFile);

export async function buildTvPreviewAssets(output) {
  const catalogue = JSON.parse(await readFile('public/catalogue.json', 'utf8'));
  catalogue.products = catalogue.products.filter(product => !product.internalOnly);
  const images = new Map();
  function localPhoto(path) {
    if (!/^\/catalogue\/[\w. -]+\.(?:jpe?g|png|webp|svg)$/i.test(path)) {
      throw new Error(`Expected a local catalogue photo: ${path}`);
    }
    const name = path.slice(1);
    const packed = name.endsWith('.svg') ? name : name + '.webp';
    images.set(name, packed);
    return './' + packed;
  }
  const fallback = localPhoto('/catalogue/option-photo-unavailable.svg');
  for (const product of catalogue.products) {
    product.images = product.images.map(localPhoto);
    product.variantImages = Object.fromEntries(
      Object.entries(product.variantImages || {}).map(([id, path]) => [id, localPhoto(path)])
    );
  }

  await mkdir(join(output, 'catalogue'), {recursive: true});
  await copyFile('public/limi-lux-bridge.js', join(output, 'limi-lux-bridge.js'));
  const queue = images.entries();
  const workers = Array.from({length: 6}, async () => {
    for (const [name, packed] of queue) {
      const input = join('public', name);
      const dest = join(output, packed);
      if (name === packed) {
        await copyFile(input, dest);
        continue;
      }
      const source = await stat(input);
      const existing = await stat(dest).catch(error => {
        if (error.code !== 'ENOENT') throw error;
      });
      if (existing && existing.mtimeMs >= source.mtimeMs) continue;
      const temp = dest + '.tmp';
      await run('magick', [input, '-auto-orient', '-thumbnail', '840x840>', '-strip', '-quality', '80', `webp:${temp}`]);
      await rename(temp, dest);
    }
  });
  await Promise.all(workers);
  await writeFile(join(output, 'catalogue.js'),
    `window.LIMI_LUX_PREVIEW = ${JSON.stringify({catalogue, fallback})};\n`);
}
