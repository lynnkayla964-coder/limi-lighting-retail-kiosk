import{readFile,writeFile,mkdir,access}from'node:fs/promises';
const file='public/catalogue.json',c=JSON.parse(await readFile(file)),raw=JSON.parse(await readFile('work/reference/tlhome-products.json'));let mapped=0,missing=0,downloaded=0;
const token=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
await mkdir('public/catalogue',{recursive:true});
for(const p of c.products){const source=raw.products.find(x=>String(x.id)===p.id);if(!source)continue;p.variantImages={};p.variantImageSources={};const visual=(source.options||[]).map((o,i)=>({o,i})).filter(({o})=>/colou?r|finish|glass/i.test(o.name));
 for(const v of source.variants){let image=source.images.find(i=>i.id===v.featured_image?.id),kind=image?'catalogue variant association':null;
  if(!image&&visual.length){const values=visual.map(({i})=>String(v['option'+(i+1)]||''));const candidates=source.images.filter(i=>{const name=token(new URL(i.src).pathname.split('/').pop());return values.every(value=>token(value).length>=4&&name.includes(token(value)))&&visual.every(({o,i:idx})=>{const value=String(v['option'+(idx+1)]||'');return !o.values.some(other=>token(other).length>token(value).length&&token(other).includes(token(value))&&name.includes(token(other)));});});if(candidates.length){image=candidates[0];kind='explicit finish/options in catalogue image filename';}}
  if(!image){missing++;continue;}const url=new URL(image.src);if(!['tlhome.co.uk','cdn.shopify.com'].includes(url.hostname)){missing++;continue;}const index=source.images.findIndex(i=>i.id===image.id);let local=index<3?p.images[index]:p.images.find(path=>path.includes('-variant-'+image.id+'.'));
  if(!local){url.searchParams.set('width','900');const r=await fetch(url);if(!r.ok){missing++;continue;}const type=r.headers.get('content-type')||'';if(!/^image\//.test(type)){missing++;continue;}const ext=type.includes('webp')?'webp':type.includes('png')?'png':'jpg';local=`/catalogue/${p.handle}-variant-${image.id}.${ext}`;const bytes=Buffer.from(await r.arrayBuffer());await writeFile('public'+local,bytes);if(!p.images.includes(local))p.images.push(local);downloaded++;}
  try{await access('public'+local)}catch{missing++;continue;}
  p.variantImages[String(v.id)]=local;p.variantImageSources[String(v.id)]={kind,sourceUrl:image.src};mapped++;
 }
}
await writeFile(file,JSON.stringify(c,null,2)+'\n');console.log(JSON.stringify({products:c.products.length,mappedVariants:mapped,missingVariantPhotos:missing,downloadedImages:downloaded}));
