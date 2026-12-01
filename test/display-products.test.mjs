import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {displayProducts,displayImages} from '../src/display-products.js';
const products=JSON.parse(readFileSync('public/catalogue.json')).products;
test('ambient shots belong to the displayed source product and retain its catalogue identity',()=>{
 const shown=displayProducts(products,18);assert.equal(shown.length,18);assert.equal(new Set(shown.map(p=>p.id)).size,18);for(const p of shown){const original=products.find(x=>x.id===p.id);assert(original.sourceGallery.some(g=>g.local===p.images[0]));assert.equal(p.name,original.name);assert.equal(p.price,original.price);}
});
test('ambient imagery never replaces the authoritative recommendation or variant photo mapping',()=>{
 const before=structuredClone(products);displayProducts(products,24);assert.deepEqual(products,before);for(const p of displayProducts(products,18))assert.strictEqual(p.variantImages,products.find(x=>x.id===p.id).variantImages);
});
test('the ambient feed uses the current clean collection order and skips unknown products',()=>{
 assert.equal(displayImages[0].handle,'talia-3-light-glass-rod-semi-flush');assert.deepEqual(displayProducts([],10),[]);
});
