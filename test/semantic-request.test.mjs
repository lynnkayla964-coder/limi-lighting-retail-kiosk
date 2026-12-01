import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {interpretRequest,validateInterpretation,fastRequest} from '../server/semantic-request.mjs';
import {AdviserBrain} from '../server/adviser-brain.mjs';
import {CatalogueSearch} from '../server/catalogue-search.mjs';
import {variantsFromCatalogue,enrichCatalogueProducts} from '../server/catalogue.mjs';
import {spokenMoney} from '../server/spoken-money.mjs';
import {VoiceSession,appendTranscript} from '../server/voice-session.mjs';
const products=JSON.parse(readFileSync('public/catalogue.json')).products,variants=variantsFromCatalogue(products),search=new CatalogueSearch({products,variants});
const brain=()=>new AdviserBrain({products,variants,search,provider:{generate:async()=>({reply:'Verified facts'})}});

test('free-form shopping and handoff intents reach the model instead of a partial keyword match',async()=>{
 for(const text of ['Could an employee come and advise us?','Send a copy over to my handset','A pendant for less than two hundred quid','Make the whole range copper instead']){
  assert.equal(fastRequest(text),null);let called=false;
  await interpretRequest({generate:async()=>{called=true;return {command:{action:'answer'}};}},text);
  assert(called);
 }
});
test('semantic facts need literal current-turn evidence and cannot import old or invented preferences',()=>{
 const r=validateInterpretation({facts:{budget:200,ceilingHeightCm:250,finish:'brass'},evidence:{budget:'under 200',ceilingHeightCm:'2.5 metres',finish:'gold'},command:{action:'recommend'}},'Pendants under 200',{});
 assert.equal(r.facts.budget,200);assert.equal(r.facts.ceilingHeightCm,undefined);assert.equal(r.facts.finish,undefined);
 const usd=validateInterpretation({facts:{budget:200},evidence:{budget:'200 dollars'},command:{action:'recommend'}},'under 200 dollars');assert.equal(usd.facts.budget,undefined);
});
test('spoken price words and range bounds constrain actual selected variants',async()=>{
 const b=brain(),text='A pendant between a hundred and two hundred quid';
 const parsed=validateInterpretation({facts:{productType:'pendants',minPrice:100,budget:200},evidence:{productType:'pendant',minPrice:'a hundred',budget:'two hundred quid'},command:{action:'recommend'}},text,b.snapshot());
 const r=await b.turn(parsed);assert(r.context.products.length);assert(r.context.products.every(p=>p.price>=100&&p.price<=200));
});
test('stacked semantic dislikes survive local extraction and more-results retrieval',async()=>{
 const b=brain();await b.turn({text:'Show me chandeliers',command:{action:'recommend'}});
 for(const [text,finish] of [['I detest gold','gold'],['Black would clash as well','black']]){
  await b.turn(validateInterpretation({facts:{excludedFinishes:[finish]},evidence:{excludedFinishes:finish},command:{action:'narrow'}},text,b.snapshot()));
 }
 assert.deepEqual(new Set(b.actions.constraints.excludedFinishes),new Set(['gold','brass','black']));
 const r=await b.turn({text:'Show me more',command:{action:'recommend'}});
 assert(r.context.products.every(p=>!/(gold|brass|black)/i.test(p.variantTitle+' '+p.displayName)));
});
test('a ceiling described under beams is retained without a room and cannot show suspended pendants',async()=>{
 const b=brain(),text='Under the beams there is barely two metres';
 const r=await b.turn(validateInterpretation({facts:{ceilingHeightCm:200,heightType:'estimated'},evidence:{ceilingHeightCm:'two metres',heightType:'barely'},command:{action:'recommend'}},text,b.snapshot()));
 assert.equal(b.actions.constraints.ceilingHeightCm,200);assert.equal(b.actions.constraints.productType,'ceiling lights');
 assert(r.context.products.every(p=>variants.find(v=>v.variantId===p.variantId)?.category==='Ceiling lights'));
});
test('semantic exterior and IP requests never retain unrated display cards',async()=>{
 const b=brain();await b.turn({text:'Show me ceiling lights',command:{action:'recommend'}});
 const r=await b.turn(validateInterpretation({facts:{environment:'outdoor'},evidence:{environment:'veranda'},command:{action:'recommend'}},'For a sheltered veranda',b.snapshot()));
 assert.equal(r.context.products.length,0);assert(r.events.some(e=>e.type==='products'&&!e.products.length));
});
test('table-lamp catalogue families are corrected at enrichment as well as variant selection',()=>{
 const p={id:'table',name:'Example Table Lamp',category:'Floor lamps',variants:[{id:'v',title:'Black',price:100,available:true}]};enrichCatalogueProducts([p]);assert.equal(p.category,'Table lamps');assert.equal(p.variantFacts.v.category,'Table lamps');
});
test('phone handoff shares exact displayed options without silently saving them',async()=>{
 const b=brain();await b.turn({text:'Show me pendants',command:{action:'recommend'}});
 const r=await b.turn({text:'Take these with me',command:{action:'phone'}}),phone=r.events.find(e=>e.action==='phone');assert(phone);assert.equal(phone.items.length,b.actions.visible.length);assert.equal(b.screen.saved.size,0);assert(phone.items.every(key=>b.actions.visible.some(p=>key===p.id+'::'+p.variantId)));
});
test('IP-rated search without a selected fitting reaches semantic request interpretation',()=>{
 assert.equal(fastRequest('Could you show fittings with an IP rating?',{constraints:{}}),null);
 assert.equal(fastRequest('What is its IP rating?',{selectedProductId:'x'}).command.action,'facts');
});
test('spoken money bounds use number parsing without converting currency or merging range endpoints',()=>{
 assert.deepEqual(spokenMoney('Keep the pendants below one hundred fifty pounds'),{budget:150});
 assert.deepEqual(spokenMoney('A pendant between one hundred and fifty and two hundred pounds'),{minPrice:150,budget:200});
 assert.deepEqual(spokenMoney('No more than two grand'),{budget:2000});
 assert.deepEqual(spokenMoney('Under two hundred dollars'),{});
 assert.deepEqual(spokenMoney('Does that light cost two hundred pounds?'),{});
});
test('a stalled semantic request is retried once before any application action',async()=>{
 let calls=0;const r=await interpretRequest({generate:async()=>{if(++calls===1)throw new DOMException('Delayed provider','TimeoutError');return{command:{action:'staff'}};}},'Could a colleague advise us?');assert.equal(calls,2);assert.equal(r.command.action,'staff');
 calls=0;await assert.rejects(interpretRequest({generate:async()=>{calls++;throw Error('Provider unavailable');}},'Could a colleague advise us?'));assert.equal(calls,2);
});
test('one spoken question records every topic, preventing a style/colour question being asked twice',()=>{
 const b=brain();b.noteSpokenQuestion('Which style or colour scheme is already in the room?');assert(b.askedQuestions.has('style'));assert(b.askedQuestions.has('roomLook'));
});
test('generic IP-only searches enforce their source rating on every result',async()=>{
 const b=brain(),r=await b.turn(validateInterpretation({command:{action:'facts'}},'Can you show only fittings with an IP rating?',b.snapshot()));assert(r.context.products.length);assert(r.context.products.every(p=>products.find(x=>x.id===p.id).ipRating));assert(r.exactReply);assert.doesNotMatch(r.reply,/all IP44|suitable for bathrooms/i);
});
test('low-ceiling selection leads with the shortest source-listed installed drops, ahead of price spread',async()=>{
 const b=brain(),r=await b.turn({text:'Ceiling lights, ceiling is 2.2 metres',command:{action:'recommend'}});assert(r.context.products.length);const rows=r.context.products.map(p=>variants.find(v=>v.variantId===p.variantId));assert(rows[0].minInstalledDropCm!=null);assert(rows[0].minInstalledDropCm<20);assert(rows.every(v=>v.mounting==='ceiling'));
});
test('a measurement reply cannot be replaced by an old option list containing the same number',async()=>{
 const {wrongSpokenFact}=await import('../shared/spoken-values.mjs');assert(wrongSpokenFact('The listed width is 40 centimetres.','Options are 40cm Round and 40cm Square.'));assert(!wrongSpokenFact('The listed width is 40 centimetres.','It measures forty centimetres across.'));
});
test('cheapest of these prices the current set without replacing it with global cheap products',async()=>{
 const b=brain();await b.turn({text:'Dining room lights',command:{action:'recommend'}});const list=structuredClone(b.actions.visible),r=await b.turn({text:'Which is the cheapest of these?',command:{action:'facts'}});assert.deepEqual(b.actions.visible,list);assert(!r.events.some(e=>e.type==='products'));assert(r.reply.includes(Number(Math.min(...list.map(p=>p.price))).toLocaleString('en-GB',{maximumFractionDigits:2})));
});
test('room aliases from the model cannot weaken the bathroom source-rating requirement',async()=>{
 const b=brain(),parsed=validateInterpretation({facts:{room:'ensuite'},evidence:{room:'ensuite'},command:{action:'recommend'}},'Something for the ensuite',b.snapshot()),r=await b.turn(parsed);assert.equal(b.actions.constraints.room,'bathroom');assert(r.context.products.length);assert(r.context.products.every(p=>products.find(x=>x.id===p.id).ipRating));
});
test('a classified headroom concern opens fit while a height-only brief leaves product cards up',async()=>{
 const b=brain();let r=await b.turn({text:'Living room ceiling lights, ceiling is 2.4 metres',command:{action:'recommend'}});assert(!r.events.some(e=>e.action==='fit'));await b.turn({text:'Open the first light',command:{action:'product',position:1}});r=await b.turn({text:'Will I bang my head?',command:{action:'fit'}});assert(r.events.some(e=>e.action==='fit'));
});
test('a human handoff remains the action when the same request also excludes a finish',async()=>{
 const b=brain(),r=await b.turn({text:'No black please; could a colleague help?',facts:{excludedFinishes:['black']},command:{action:'staff'}});assert(r.events.some(e=>e.action==='staff'));assert(!r.events.some(e=>e.type==='products'));
});
test('leaving the shortlist for the lights uses the confirmed navigation path',async()=>{
 const r=await interpretRequest({generate(){throw Error('Unnecessary interpretation');}},'Go back to the lights',{context:{screen:'shortlist'}});assert.equal(r.command.action,'picks');
 const {wrongSpokenFact}=await import('../shared/spoken-values.mjs');assert(wrongSpokenFact('Removed that option from your shortlist.','Saved 2 options.'));assert(wrongSpokenFact('Here is your shortlist.','Saved that option to your shortlist.'));
});
test('speech-deferred reset reaches the wire before the terminal done event',()=>{
 const b=brain(),events=[],s=new VoiceSession({provider:{},actions:b.actions,search,emit:e=>events.push(e)});s.afterSpeechEvents=[{type:'ui',action:'reset'}];s.onEvent({type:'done'});const reset=events.findIndex(e=>e.type==='ui-batch'&&e.afterSpeech);assert(reset>=0);assert(reset<events.findIndex(e=>e.type==='done'));s.close();
});
test('an ASR turn without a waiting tool uses one fresh reply stream and fences late tools',async()=>{
 const b=brain(),connections=[],sent=[],provider={composeReply(){},openVoice:async args=>{const slot=connections.length;connections.push(args);return{sendText:t=>sent.push({slot,t}),restoreContext(){},endAudio(){},close(){}};}},s=new VoiceSession({provider,actions:b.actions,search,emit(){}});await s.connect();s.input='Living room lights';await s.prepareAction(s.input,{replace:true});await new Promise(setImmediate);assert.equal(connections.length,2);assert.equal(sent.length,0);assert.deepEqual(connections[0].act('control_screen',{action:'reset'}),{cancelled:true});assert(s.actions.visible.length);connections[1].emit({type:'ready'});assert.equal(sent.length,1);assert.equal(sent[0].slot,1);s.close();
});
test('typed turns can use isolated reply streams without duplicating their user history',async()=>{
 const b=brain(),connections=[],sent=[],provider={composeReply(){},isolateReplies:true,openVoice:async args=>{connections.push(args);return{sendText:t=>sent.push(t),restoreContext(){},endAudio(){},close(){}};}},s=new VoiceSession({provider,actions:b.actions,search,emit(){}});await s.connect();s.handle({type:'text',text:'Living room lights'});await new Promise(setImmediate);assert.equal(connections.length,2);connections[1].emit({type:'ready'});assert.equal(sent.length,1);connections[1].emit({type:'output',text:'Which colours are in your room?'});connections[1].emit({type:'done'});assert.equal(s.history.filter(m=>m.role==='user'&&m.text==='Living room lights').length,1);s.close();
});
test('duplicate transcript chunks with whitespace changes and clipped acknowledgements are handled',async()=>{
 assert.equal(appendTranscript('Here are your options.','  Here are your options.  '),'Here are your options.');const {wrongSpokenFact}=await import('../shared/spoken-values.mjs');assert(wrongSpokenFact('Here are your lighting options.','Here are'));assert(!wrongSpokenFact('Here are your lighting options.','Here are your lighting options.'));
 assert.equal(appendTranscript('Some options. Do you prefer crystal','Do you prefer crystal or metal?'),'Some options. Do you prefer crystal or metal?');
});
test('an interpreted fixture finish takes priority over a room-palette fallback, while a bare palette answer stays a palette',async()=>{
 const b=brain();b.actions.constraints={room:'hallway',productType:'ceiling lights'};b.pendingQuestion='roomLook';b.askedQuestions.add('roomLook');let r=await b.turn(validateInterpretation({facts:{finish:'brass'},evidence:{finish:'Brass'},command:{action:'recommend'}},'Brass would suit it better',b.snapshot()));assert.equal(b.actions.constraints.finish,'brass');assert(!b.actions.constraints.colourScheme);assert(r.context.products.length);assert(r.context.products.every(p=>/brass/i.test(p.verifiedFinish)));
 const c=brain();c.actions.constraints={room:'living room',productType:'ceiling lights'};c.pendingQuestion='roomLook';await c.turn(validateInterpretation({facts:{finish:'white'},evidence:{finish:'White'},command:{action:'recommend'}},'White',c.snapshot()));assert(!c.actions.constraints.finish);assert.equal(c.actions.constraints.colourScheme,'White');
 const d=brain();d.actions.constraints={room:'living room',productType:'ceiling lights'};d.pendingQuestion='roomLook';const text='Make it brass to match my black sofa';await d.turn(validateInterpretation({facts:{finish:'black'},evidence:{finish:'black'},command:{action:'recommend'}},text,d.snapshot()));assert.equal(d.actions.constraints.finish,'brass');assert(d.actions.visible.every(p=>/brass/i.test(p.verifiedFinish)));
 const specific=validateInterpretation({facts:{finish:'brass'},evidence:{finish:'brass'},command:{action:'finish',position:2,finish:'brass'}},'Show the second light in brass',{constraints:{productType:'ceiling lights'}});assert.equal(specific.command.action,'finish');assert.equal(specific.command.position,2);
 const range=validateInterpretation({facts:{finish:'brass'},evidence:{finish:'brass'},command:{action:'recommend'}},'Show me brass ceiling lights',{selectedProductId:'selected',constraints:{productType:'ceiling lights'}});assert.equal(range.command.action,'recommend');
});
test('an options read-out must include an actual option rather than only the product name',async()=>{
 const {wrongSpokenFact}=await import('../shared/spoken-values.mjs');assert(wrongSpokenFact('Crystallite Chandelier – Gold has Size: 24-Pendant, 12-Pendant, 6-Pendant.','Crystallite Chandelier – Gold'));assert(!wrongSpokenFact('Crystallite Chandelier – Gold has Size: 24-Pendant, 12-Pendant, 6-Pendant.','It comes in twenty four pendant, twelve pendant and six pendant.'));assert(wrongSpokenFact('Lana Pendant Light has Size: Small, Medium, Large; Colour: Brushed Gold, Antique Silver.','Lana Pendant Light'));
});
test('product-intro fallback uses listed drop or selected-size specifications instead of a marketing headline',async()=>{
 const b=brain();let r=await b.turn({text:'Show me Amelia Chandelier – Eight Arm',command:{action:'product',productName:'Amelia Chandelier – Eight Arm'}});assert.match(r.reply,/minimum installed drop is 60/);r=await b.turn({text:'Show me Odessa Chandelier',command:{action:'product',productName:'Odessa Chandelier'}});assert.match(r.reply,/45CM Length 50cm/);
 assert.equal(fastRequest('Which one would you recommend?',b.snapshot()).command.action,'recommend');
});

test('an incidental utterance cannot open an unsolicited staff handoff',()=>{assert.equal(validateInterpretation({command:{action:'staff'}},"That's when you can go right in.").command.action,'answer');assert.equal(validateInterpretation({command:{action:'staff'}},'Can I speak to someone?').command.action,'staff');});
