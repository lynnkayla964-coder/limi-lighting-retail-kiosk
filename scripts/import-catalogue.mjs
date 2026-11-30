import fs from 'node:fs/promises';
import * as cheerio from 'cheerio';
const base='https://tlhome.co.uk';
const handles=['wisp-flush-ceiling-light','eira-pendant-light','lucian-chandelier','lucian-linear-chandelier','lucian-single-pendant','fred-pendant-light','cala-chandelier','mendez-chandelier','neris-globe-cartwheel-pendant','alba-alabaster-ceiling-light','lana-ceiling-light','rae-wall-light','meca-extendable-linear-pendant','orla-double-loop-flush-ceiling-light','colorado-large-semi-flush-light','velisse-flushed-chandelier','velisse-hanging-chandelier-copy','velisse-wall-light-copy'];
await fs.mkdir('work/reference',{recursive:true});
await fs.mkdir('public/catalogue',{recursive:true});
const feed=await fetch(base+'/products.json?limit=250').then(r=>r.json());
await fs.writeFile('work/reference/tlhome-products.json',JSON.stringify(feed,null,2));
const products=[];
for(const handle of handles){
 const p=feed.products.find(x=>x.handle===handle); if(!p){console.log('Missing',handle);continue;}
 const html=await fetch(base+'/products/'+handle).then(r=>r.text());
 await fs.writeFile('work/reference/'+handle+'.html',html);
 const $=cheerio.load(html);$('script,style,nav,header,footer').remove();
 const text=$('main').text().replace(/\s+/g,' ').trim();
 const dimensionBlock=text.match(/Product Dimensions(.*?)(?:UK Designed|Will It Fit|Materials|Bespoke)/i)?.[1]?.trim()||'';
 const sizes=dimensionBlock.match(/Size\s+(.+?)(?:Minimum Drop|Maximum Drop|Small Size|Medium Size|Large Size|$)/i)?.[1]?.trim()||null;
 const min=dimensionBlock.match(/Minimum Drop\s*([\d.]+)\s*cm/i);
 const max=dimensionBlock.match(/Maximum Drop\s*([\d.]+)\s*cm/i);
 const height=sizes?.match(/([\d.]+)\s*cm\s*H/i);
 let category=/wall/i.test(p.title)?'Wall lights':/flush|ceiling/i.test(p.title)?'Ceiling lights':/chandelier/i.test(p.title)?'Chandeliers':'Pendants';
 const imgs=[],imagePaths={};
 for(const [i,img] of p.images.slice(0,3).entries()){
  const url=new URL(img.src);url.searchParams.set('width',i===0?'900':'700');
  const response=await fetch(url);if(!response.ok)continue;
  const ext=response.headers.get('content-type')?.includes('webp')?'webp':response.headers.get('content-type')?.includes('png')?'png':'jpg';
  const path=`/catalogue/${handle}-${i}.${ext}`;await fs.writeFile('public'+path,Buffer.from(await response.arrayBuffer()));imgs.push(path);imagePaths[img.id]=path;
 }
 const variants=p.variants.map(v=>({id:String(v.id),title:v.title,price:Number(v.price),available:v.available}));
 const description=cheerio.load(p.body_html||'').text().trim();
 products.push({id:String(p.id),handle,name:p.title,category,description,price:Math.min(...variants.map(v=>v.price)),variants,variantImages:Object.fromEntries(p.variants.filter(v=>imagePaths[v.featured_image?.id]).map(v=>[String(v.id),imagePaths[v.featured_image.id]])),images:imgs,options:p.options,dimensions:sizes,minDropCm:min?Number(min[1]):null,maxDropCm:max?Number(max[1]):null,heightCm:height?Number(height[1]):null,dimensionSource:dimensionBlock,ipRating:text.match(/IP Rating:\s*(IP\d+)/i)?.[1]||null,sourceUrl:base+'/products/'+handle,needsReview:handle==='eira-pendant-light'?'The description refers to wall lights; pendant dimensions are listed separately.':null});
 console.log(p.title, sizes, min?.[1]||'');
}
await fs.writeFile('public/catalogue.json',JSON.stringify({source:base,checkedAt:new Date().toISOString(),products},null,2));
console.log('Imported',products.length);
