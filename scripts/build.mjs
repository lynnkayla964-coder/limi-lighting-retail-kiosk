import{build}from'esbuild';import{mkdir,readFile,writeFile}from'node:fs/promises';import{copyChanged}from'./static-copy.mjs';
await mkdir('dist/assets',{recursive:true});await copyChanged('public','dist');
const deps=process.env.LIMI_BUILD_DEPENDENCIES;
const plugins=deps?[{name:'machine-local-dependencies',setup(b){b.onResolve({filter:/^(?:@|[A-Za-z])/},async args=>{if(args.pluginData?.localDeps)return;return b.resolve(args.path,{resolveDir:deps,kind:args.kind,pluginData:{localDeps:true}});});}}]:[];
await build({entryPoints:['src/main.jsx'],bundle:true,target:'chrome79',minify:true,external:['/fonts/*'],outdir:'dist/assets',loader:{'.js':'jsx'},define:{'process.env.NODE_ENV':'"production"'},plugins,logLevel:'info'});
const html=(await readFile('index.html','utf8')).replace('<script type="module" src="/src/main.jsx"></script>','<link rel="stylesheet" href="/assets/main.css"><script type="module" src="/assets/main.js"></script>');await writeFile('dist/index.html',html);
