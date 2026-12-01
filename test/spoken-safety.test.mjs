import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unverifiedFitClaim,safeFitReply,withoutRepeatedQuestions} from '../shared/spoken-safety.mjs';
import {VoiceSession} from '../server/voice-session.mjs';
import {AdviserBrain} from '../server/adviser-brain.mjs';
import {variantsFromCatalogue} from '../server/catalogue.mjs';
import {CatalogueSearch} from '../server/catalogue-search.mjs';
const products=JSON.parse(readFileSync('public/catalogue.json')).products,variants=variantsFromCatalogue(products),search=new CatalogueSearch({products,variants});
const bytes=Buffer.alloc(480).toString('base64');
function session(events,readVerified){const provider={readVerified,openVoice:async()=>({sendText(){},restoreContext(){},close(){}})},b=new AdviserBrain({provider,products,variants,search});b.actions.constraints={room:'living room',ceilingHeightCm:270,heightType:'measured'};const s=new VoiceSession({provider,actions:b.actions,search,emit:e=>events.push(e)});s.preparedTurn=true;s.turnVersion=1;return s;}

test('ceiling-fit assurances are distinguished from a price cap, recorded height and unconfirmed fit',()=>{
 assert(unverifiedFitClaim('These options fit your 2.7 metre ceiling height.'));
 assert(unverifiedFitClaim('This will not fit under your ceiling.'));
 assert(unverifiedFitClaim('There is plenty of headroom.'));
 assert(!unverifiedFitClaim('These fit within £500. Your 2.7 metre height is recorded.'));
 assert(!unverifiedFitClaim('I cannot confirm whether it fits your ceiling.'));
 assert(!unverifiedFitClaim('There are no verified outdoor fittings. Staff can help find suitable outdoor lighting.'));
 assert(!unverifiedFitClaim('It hangs 35 centimetres down, leaving 205 centimetres from the floor. Staff should confirm installation.'));
});
test('unsafe generated audio and captions are withheld and replaced once with the verified provisional reply',async()=>{
 const events=[];let reads=0;const s=session(events,async(text,{emit})=>{reads++;assert(!unverifiedFitClaim(text));emit({type:'output',text});emit({type:'audio',data:bytes});});s.armSpeechGuard({reply:'Do you prefer a modern or traditional style?'},{action:'recommend'});s.onEvent({type:'output',text:'These fit your 2.7 metre ceiling.'});s.onEvent({type:'audio',data:bytes});assert(!events.some(e=>e.type==='audio'||e.type==='output'));s.onEvent({type:'done'});await new Promise(setImmediate);assert.equal(reads,1);assert.equal(events.filter(e=>e.type==='audio').length,1);assert(events.filter(e=>e.type==='output').every(e=>!unverifiedFitClaim(e.text)));assert(events.some(e=>e.type==='done'));s.close();
});
test('a safe reply retains its original audio order after validation',()=>{
 const events=[],s=session(events,async()=>{throw Error('Unexpected retry')});s.armSpeechGuard({reply:'Which style do you prefer?'},{action:'recommend'});s.onEvent({type:'output',text:'Your ceiling height is noted; installation clearance needs checking.'});s.onEvent({type:'audio',data:bytes});assert(!events.some(e=>e.type==='audio'));s.onEvent({type:'done'});assert.deepEqual(events.filter(e=>['output','audio','done'].includes(e.type)).map(e=>e.type),['output','audio','done']);s.close();
});
test('an invalid repair is bounded, emits no unsafe audio, and leaves the session usable',async()=>{
 const events=[];let reads=0;const s=session(events,async(_text,{emit})=>{reads++;emit({type:'output',text:'These fit your ceiling.'});emit({type:'audio',data:bytes});});s.armSpeechGuard({reply:'Which style would you like?'},{action:'recommend'});s.onEvent({type:'output',text:'These fit your ceiling.'});s.onEvent({type:'audio',data:bytes});s.onEvent({type:'done'});await new Promise(setImmediate);assert.equal(reads,1);assert(!events.some(e=>e.type==='audio'));assert(events.some(e=>e.type==='error'&&e.recoverable));assert(events.some(e=>e.type==='done'));assert(!s.closed);s.close();
});
test('a safe replacement keeps an allowed discovery question and does not certify fit',()=>{
 const r=safeFitReply({ceilingHeightCm:270,baseReply:'These fit your ceiling. What colours are in the room?'});assert.match(r,/2.7 metre/);assert.match(r,/What colours/);assert(!unverifiedFitClaim(r));
});
test('estimated heights remain labelled as estimates in a corrected reply',()=>{
 assert.match(safeFitReply({ceilingHeightCm:240,heightType:'estimated',baseReply:'What style do you prefer?'}),/estimated 2.4 metre/);
});
test('a photo-result narration starts a separate validated reply turn',async()=>{
 const events=[];const s=session(events,async(text,{emit})=>{emit({type:'output',text});emit({type:'audio',data:bytes});});await s.connect();s.turnVersion=7;s.hasReadout=true;s.readoutUsedVersion=7;s.handle({type:'narrate',text:'These options fit your 2.7 metre ceiling.'});assert.equal(s.turnVersion,8);s.onEvent({type:'output',text:'These options fit your 2.7 metre ceiling.'});s.onEvent({type:'audio',data:bytes});s.onEvent({type:'done'});await new Promise(setImmediate);assert(events.filter(e=>e.type==='output').every(e=>!unverifiedFitClaim(e.text)));assert(events.some(e=>e.type==='audio'));s.close();
});
test('new photo picks clear a stale fit and product reference from the previous screen',()=>{
 const b=new AdviserBrain({provider:{},products,variants,search});b.screen.openProductId=products[0].id;b.screen.lastDiscussed={id:products[0].id};b.fit.current={productId:products[0].id};const p=products[1],v=p.variants[0];b.restore({screen:'picks',products:[{id:p.id,variantId:v.id,reason:'Photo style match',checks:[]}]});assert.equal(b.fit.current,null);assert.equal(b.screen.openProductId,null);assert.equal(b.screen.lastDiscussed,null);
});
test('repeated generated questions are re-spoken once with the useful original introduction intact',async()=>{
 const raw='Here are some decorative options. Do you prefer crystal or metal? Do you prefer crystal or metal?',clean=withoutRepeatedQuestions(raw);assert(clean.repeated);assert.equal(clean.text,'Here are some decorative options. Do you prefer crystal or metal?');const events=[];let spoken;const s=session(events,async(text,{emit})=>{spoken=text;emit({type:'output',text});emit({type:'audio',data:bytes});});s.armSpeechGuard({reply:'Which style do you prefer?'},{action:'recommend'});s.onEvent({type:'output',text:raw});s.onEvent({type:'audio',data:bytes});s.onEvent({type:'done'});await new Promise(setImmediate);assert.equal(spoken,clean.text);assert.equal(events.filter(e=>e.type==='audio').length,1);assert.equal(events.filter(e=>e.type==='output').at(-1).fullText,clean.text);s.close();
});

test('a known ceiling measurement is not requested again, while confidence and drop questions remain valid',async()=>{const{withoutKnownCeilingQuestion}=await import('../shared/spoken-safety.mjs');const c={ceilingHeightCm:240,heightType:'measured'};assert.deepEqual(withoutKnownCeilingQuestion('It has a minimum drop of 35 centimetres. Do you have your ceiling height?',c),{text:'It has a minimum drop of 35 centimetres.',removed:true});assert.equal(withoutKnownCeilingQuestion('How high is your ceiling?',c).removed,true);assert.equal(withoutKnownCeilingQuestion('Is your ceiling height measured or estimated?',c).removed,false);assert.equal(withoutKnownCeilingQuestion('What minimum drop would you prefer?',c).removed,false);assert.equal(withoutKnownCeilingQuestion('How high is your ceiling?',{}).removed,false);});

test('spoken result counts must match the products actually displayed',async()=>{const{wrongDisplayedCount}=await import('../shared/spoken-safety.mjs');assert(wrongDisplayedCount("I've put three on screen",Array(8).fill({})));assert(wrongDisplayedCount('I am showing you 20 options',Array(10).fill({})));assert(!wrongDisplayedCount('I am showing three lights',Array(3).fill({})));assert(!wrongDisplayedCount('Three lights would cost £900',Array(8).fill({})));});
