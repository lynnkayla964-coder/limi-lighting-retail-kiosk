import {build} from 'esbuild';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {copyChanged} from './static-copy.mjs';
import {buildTvPreviewAssets} from './tv-preview-assets.mjs';

const tvPreview = process.argv.includes('--tv-preview');
const output = tvPreview ? 'dist-tv' : 'dist';
const assets = join(output, 'assets');
await mkdir(assets, {recursive: true});
if (!tvPreview) await copyChanged('public', output);

const deps = process.env.LIMI_BUILD_DEPENDENCIES;
const plugins = deps ? [{
  name: 'machine-local-dependencies',
  setup(builder) {
    builder.onResolve({filter: /^(?:@|[A-Za-z])/}, args => {
      if (!args.pluginData?.localDeps) {
        return builder.resolve(args.path, {resolveDir: deps, kind: args.kind, pluginData: {localDeps: true}});
      }
    });
  }
}] : [];

await Promise.all([
  build({
    entryPoints: ['src/main.jsx'],
    bundle: true,
    target: 'chrome79',
    inject: ['src/tv-browser-compat.js'],
    minify: true,
    external: ['/fonts/*'],
    outdir: assets,
    loader: {'.js': 'jsx'},
    define: {'process.env.NODE_ENV': '"production"'},
    plugins,
    logLevel: 'info'
  }),
  tvPreview && buildTvPreviewAssets(output)
]);

let html = await readFile('index.html', 'utf8');
if (tvPreview) {
  // Local, sandboxed frames can load classic scripts and embedded fonts.
  const cssPath = join(assets, 'main.css');
  let css = await readFile(cssPath, 'utf8');
  for (const font of ['raleway', 'cormorant']) {
    const data = await readFile(`public/fonts/${font}.woff2`, 'base64');
    css = css.replace(`/fonts/${font}.woff2`, `data:font/woff2;base64,${data}`);
  }
  await writeFile(cssPath, css);
  html = html.replace('<title>TL Home · Your lighting adviser</title>', '<title>LIMI Lighting</title>');
  html = html.replace('src="/limi-lux-bridge.js"', 'src="./limi-lux-bridge.js"');
  html = html.replace('<script type="module" src="/src/main.jsx"></script>',
    '<link rel="stylesheet" href="./assets/main.css"><script src="./catalogue.js"></script><script src="./assets/main.js"></script>');
} else {
  html = html.replace('<script type="module" src="/src/main.jsx"></script>',
    '<link rel="stylesheet" href="/assets/main.css"><script type="module" src="/assets/main.js"></script>');
}
await writeFile(join(output, 'index.html'), html);
