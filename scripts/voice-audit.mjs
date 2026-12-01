import WebSocket from 'ws';
import vm from 'node:vm';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {performance} from 'node:perf_hooks';
import {resolve} from 'node:path';
import {PresentationQueue} from '../src/presentation.js';
import {voiceScenarios} from '../test/fixtures/voice-scenarios.mjs';
import {voices,utteranceAsset,wakeAsset,shopBed,INPUT_RATE} from './voice-audit-assets.mjs';

const command=promisify(execFile),sleep=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));
const digest=b=>createHash('sha256').update(b).digest('hex');
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const base=process.env.VOICE_AUDIT_BASE||'http://localhost:5174';
const output=resolve(process.env.VOICE_AUDIT_OUTPUT||'work/voice-run-'+stamp+'.json');
const rootTick=performance.now(),clock=()=>Number((performance.now()-rootTick).toFixed(3));
const selectedIds=process.env.VOICE_AUDIT_IDS?.split(',');
const scenarios=voiceScenarios.filter(s=>!selectedIds||selectedIds.includes(s.id));
const microphoneCode=await readFile('public/mic-worklet.js','utf8'),wakeCode=await readFile('public/wake-worklet.js','utf8');
const catalogueBytes=await readFile('public/catalogue.json'),catalogue=JSON.parse(catalogueBytes).products;
const products=new Map(catalogue.map(p=>[String(p.id),p]));
const serverStatus=await fetch(base+'/api/status').then(r=>r.json());
const revision=(await command('git',['rev-parse','HEAD'])).stdout.trim();
const results={schemaVersion:1,startedAt:new Date().toISOString(),base,revision,runtimeRevision:process.env.VOICE_AUDIT_RUNTIME_REVISION||revision,runtimeBundleSha256:process.env.VOICE_AUDIT_RUNTIME_BUNDLE?digest(await readFile(process.env.VOICE_AUDIT_RUNTIME_BUNDLE)):null,rigSha256:digest(await readFile(new URL(import.meta.url))),fixtureSha256:digest(await readFile('test/fixtures/voice-scenarios.mjs')),serverStatus,
 acceptance:'Ungraded observations. Claude grades G1–G9; Kayla live demo remains final sign-off.',
 inputPath:{kind:'macOS say → 24 kHz mono PCM → unmodified production mic AudioWorklet → 16 kHz PCM WebSocket frames',quantumSamples:128,voiceApi:'/api/voice',typedCustomerMessagesSent:0,microphoneWorkletSha256:digest(microphoneCode),wakeWorkletSha256:digest(wakeCode),planSha256:digest(await readFile('work/claude-voice-test-plan.md')),catalogueSha256:digest(catalogueBytes),acousticSpeakerLoop:false,browserCaptureNoiseSuppressionSimulated:false},
 conditions:{voices,speedsWpm:[170,210],markedPauseMs:800,roomToneBeforeAfterMs:300,noise:'Synthetic three-voice shop babble, 20 dB below source speech RMS; continuous during each noisy conversation. Injection is before the production worklet, after the browser capture boundary.',bargeIn:'Next speaker starts 1000 ms after the first reply audio begins playback.'},conversations:[]};
await mkdir('work',{recursive:true});
let saveQueue=Promise.resolve();
function save(){saveQueue=saveQueue.then(async()=>{const temp=output+'.tmp';await writeFile(temp,JSON.stringify(results,null,2));await rename(temp,output)});return saveQueue;}
const bed=await shopBed();results.conditions.noiseBedSha256=bed.sha256;

// This is the actual production processor, evaluated with the browser's small
// AudioWorklet host interface. Its VAD/downsampling/chunking are not reimplemented.
class MicrophonePump{
 constructor({send,noisy=false,baselineRms=.08,wake=false}){
  Object.assign(this,{send,noisy,baselineRms,wake});this.rate=wake?16000:INPUT_RATE;this.offset=0;this.stopped=false;this.jitter={frames:0,maxLateMs:0,over20Ms:0};
  let Processor;const host={sampleRate:this.rate,AudioWorkletProcessor:class{constructor(){this.port={postMessage:send}}},registerProcessor:(_name,C)=>Processor=C};
  vm.runInNewContext(wake?wakeCode:microphoneCode,host);this.processor=new Processor();
 }
 play(asset,row,background){if(this.clip)throw Error('Overlapping main-speaker clips');let resolveStart,resolveEnd;const started=new Promise(r=>resolveStart=r),ended=new Promise(r=>resolveEnd=r);this.clip={asset,row,background,at:0,pre:Math.round(this.rate*.3),post:Math.round(this.rate*.3),resolveStart,resolveEnd};return{started,ended};}
 async start(){let target=performance.now();while(!this.stopped){const late=Math.max(0,performance.now()-target);this.jitter.frames++;this.jitter.maxLateMs=Math.max(this.jitter.maxLateMs,late);if(late>20)this.jitter.over20Ms++;if(late>100)target=performance.now();const frame=new Float32Array(128),c=this.clip;const signalRms=c?.asset.rms||this.baselineRms;const noiseScale=(this.noisy?signalRms*.1:.0004)/(bed.rms||1);
   if(c&&!c.began){c.began=true;c.row.inputStreamStartMs=clock();c.row.noiseSpeechRms=signalRms;c.row.noiseScale=noiseScale;c.resolveStart();}
   for(let i=0;i<frame.length;i++){
    let value=0;const j=c?c.at+i-c.pre:-1;if(c&&j>=0&&j<c.asset.samples)value=c.asset.pcm.readInt16LE(j*2)/32768;
    value+=bed.pcm.readInt16LE(((this.offset+i)%(bed.pcm.length/2))*2)/32768*noiseScale;
    if(c?.background){const k=j-Math.round(.15*this.rate);if(k>=0&&k<c.background.samples)value+=c.background.pcm.readInt16LE(k*2)/32768*(c.asset.rms*.1/(c.background.rms||1));}
    frame[i]=Math.max(-1,Math.min(1,value));
   }
   if(c){if(c.row.speechStartMs===undefined&&c.at+128>=c.pre)c.row.speechStartMs=clock();if(c.row.speechEndMs===undefined&&c.at+128>=c.pre+c.asset.samples)c.row.speechEndMs=clock();}
   this.processor.process([[frame]]);this.offset+=frame.length;
   if(c){c.at+=frame.length;if(c.at>=c.pre+c.asset.samples+c.post){c.row.inputStreamEndMs=clock();this.clip=null;c.resolveEnd();}}
   target+=frame.length/this.rate*1000;await sleep(target-performance.now());
  }}
 stop(){this.stopped=true;}
}

function publicOption(item){const p=products.get(String(item.id)),v=p?.variants.find(v=>String(v.id)===String(item.variantId||item.selectedVariantId));return{id:String(item.id),name:item.displayName||item.name||p?.name,variantId:item.variantId||item.selectedVariantId,variant:item.variantTitle??v?.title,price:item.price??v?.price,image:item.image||p?.variantImages?.[v?.id],reason:item.reason,checks:item.checks};}
class VoiceClient{
 constructor(record){this.record=record;this.clientMessageTypes={};this.snapshot={screen:'home',panel:null,cards:[],saved:[]};this.list=[];this.current=null;this.audioEnd=0;this.closed=false;this.events=[];this.imageCache=new Map();this.presentation=new PresentationQueue({prepare:e=>this.prepare(e),deliver:e=>this.deliver(e)});}
 log(type,data={}){const e={atMs:clock(),type,...data};this.events.push(e);return e;}
 async prepare(e){const urls=(e.type==='products'?e.products||[]:[]).map(p=>p.image).filter(Boolean);if(!urls.length)return;await Promise.race([Promise.all(urls.map(async url=>{if(!this.imageCache.has(url))this.imageCache.set(url,fetch(base+url).then(async r=>({status:r.status,bytes:(await r.arrayBuffer()).byteLength})).catch(error=>({error:error.message})));return this.imageCache.get(url);})),sleep(750)]);}
 async open(){this.ws=new WebSocket(base.replace('http','ws')+'/api/voice',{origin:base});let readyResolve,readyReject;const ready=new Promise((r,j)=>{readyResolve=r;readyReject=j});this.ws.on('error',error=>{this.log('socket-error',{message:error.message});readyReject(error)});this.ws.on('close',(code,reason)=>{this.closed=true;this.log('socket-close',{code,reason:String(reason)});readyReject(Error('Voice socket closed before ready'));});
  this.ws.on('message',raw=>{let e;try{e=JSON.parse(raw)}catch{return}if(e.type==='ready')readyResolve();const rawAt=clock();if(e.type==='audio'){const bytes=Buffer.from(e.data||'','base64');this.log('raw-audio',{bytes:bytes.length,durationMs:bytes.length/48,sha256:digest(bytes),turn:this.current?.index});if(this.current&&this.current.rawFirstAudioMs===undefined)this.current.rawFirstAudioMs=rawAt;}else this.log('server',{event:e,turn:this.current?.index});this.presentation.push(e).catch(error=>this.log('presentation-error',{message:error.message}));});
  let timer;try{await Promise.race([ready,new Promise((_,j)=>timer=setTimeout(()=>j(Error('Voice ready timeout')),15000))]);}finally{clearTimeout(timer)}
  this.pump=new MicrophonePump({noisy:this.record.noisy,baselineRms:this.record.baselineRms,send:data=>this.microphone(data)});this.pumpPromise=this.pump.start();
 }
 send(e){if(this.ws?.readyState===1){this.clientMessageTypes[e.type]=(this.clientMessageTypes[e.type]||0)+1;if(e.type!=='audio')this.log('client',{event:e,turn:this.current?.index});this.ws.send(JSON.stringify(e));}}
 microphone(data){if(data?.type){const event=this.log('microphone',{event:data,turn:this.current?.index});if(this.current){this.current.microphoneEvents.push(event);if(data.type==='speech_end')this.current.vadSpeechEndMs=event.atMs;}this.send(data);return;}const bytes=ArrayBuffer.isView(data)?Buffer.from(data.buffer,data.byteOffset,data.byteLength):Buffer.from(data);if(this.current){this.current.inputPcmBytes+=bytes.length;this.current.inputHasher.update(bytes);}this.send({type:'audio',data:bytes.toString('base64')});}
 apply(e){const s=this.snapshot;if(e.type==='products'){this.list=e.products.map(publicOption);s.screen='picks';s.cards=this.list.map(p=>({id:p.id,variantId:p.variantId}));if(!e.keepProductOpen){s.panel=null;delete s.productId;delete s.variantId;delete s.fit;}this.current?.screenChanges.push({atMs:clock(),type:'products',products:this.list,imageFetch:[]});}
  if(e.type!=='ui')return;const a=e.action;if(['home','picks','shortlist','browse'].includes(a)){s.screen=a;s.panel=null;delete s.fit;delete s.productId;delete s.variantId;}if(a==='picks')s.cards=this.list.map(p=>({id:p.id,variantId:p.variantId}));if(a==='home')s.cards=[];if(a==='product'){s.panel='product';s.productId=e.productId;s.variantId=e.variantId;}if(a==='fit'){s.panel='fit';s.fit=e;s.productId=e.productId;s.variantId=e.variantId;}if(a==='close'){s.panel=null;delete s.fit;delete s.productId;delete s.variantId;}if(['staff','phone','photo'].includes(a))s.panel=a;if(a==='save'&&!s.saved.some(p=>p.id===e.productId&&p.variantId===e.variantId))s.saved.push({id:e.productId,variantId:e.variantId});if(a==='unsave')s.saved=s.saved.filter(p=>p.id!==e.productId||e.variantId&&p.variantId!==e.variantId);if(a==='shortlist')s.cards=s.saved;if(a==='reset'){this.snapshot={screen:'home',panel:null,cards:[],saved:[]};this.list=[];}this.current?.screenChanges.push({atMs:clock(),type:'ui',event:e,product:e.productId?publicOption({id:e.productId,variantId:e.variantId}):undefined});
 }
 deliver(e){const row=this.current;if(e.afterSpeech&&this.audioEnd>clock()){const delay=this.audioEnd-clock();setTimeout(()=>this.deliver({...e,afterSpeech:false}),delay);return;}
  if(e.type==='audio'){const bytes=Buffer.from(e.data||'','base64'),now=clock();this.audioEnd=Math.max(now+40,this.audioEnd)+bytes.length/48;if(row){row.firstAudioMs??=now;row.outputAudioBytes+=bytes.length;row.outputHasher.update(bytes);row.playbackEndMs=this.audioEnd;}return;}
  if(e.type==='input'&&row){row.heard=e.fullText??((row.heard||'')+(e.text||''));row.inputTranscripts.push({atMs:clock(),text:e.text,fullText:e.fullText,finished:e.finished});}
  if(e.type==='output'&&row){row.said=e.fullText??((row.said||'')+(e.text||''));row.outputTranscripts.push({atMs:clock(),text:e.text,fullText:e.fullText});}
  if(e.type==='interrupted'){this.audioEnd=clock();if(row)row.interruptions.push({atMs:clock(),reason:e.reason||null});}
  if(e.type==='done'&&row)row.doneMs=clock();if(e.type==='error'&&row)row.errors.push({atMs:clock(),...e});if(e.type==='brief'&&row)row.brief=e.brief;if(e.context&&row)row.constraints=e.context.constraints;
  if(e.type==='products'){this.apply(e);for(const ui of e.ui||[])this.apply(ui);}else if(e.type==='ui-batch')for(const ui of e.events||[])this.apply(ui);else this.apply(e);
  if(e.requestId&&e.type!=='screen-confirmed')this.send({type:'screen',requestId:e.requestId,snapshot:this.snapshot});
 }
 newRow(index,definition){const row={index,customer:definition.text,bargeAfterFirstAudioMs:definition.bargeAfterFirstAudioMs,backgroundSpeech:definition.backgroundSpeech,heard:'',said:'',microphoneEvents:[],inputTranscripts:[],outputTranscripts:[],screenChanges:[],errors:[],interruptions:[],inputPcmBytes:0,outputAudioBytes:0,inputHasher:createHash('sha256'),outputHasher:createHash('sha256'),startMs:clock()};this.record.turns.push(row);this.current=row;return row;}
 async greeting(){const row=this.newRow(-1,{text:'[voice session opened after wake]'});this.record.turns.pop();this.record.greeting=row;this.send({type:'greet'});await this.settle(row,clock()+25000);this.finish(row);this.current=null;}
 async settle(row,deadline,nextBarge){while(clock()<deadline&&!this.closed){if(nextBarge&&row.firstAudioMs!==undefined&&clock()>=row.firstAudioMs+nextBarge-300){row.endReason='next-customer-barge-in';return;}if(row.doneMs!==undefined&&clock()>=Math.max(row.playbackEndMs||0,row.doneMs)+100){row.endReason='reply-complete';return;}await sleep(20);}row.endReason=this.closed?'socket-closed':'observation-timeout';}
 finish(row){if(row.finalized)return;row.finalized=true;row.endMs=clock();row.interruptedCount=row.interruptions.length;row.timing={firstAudioAfterSpeechEndMs:row.firstAudioMs!==undefined&&row.speechEndMs!==undefined?row.firstAudioMs-row.speechEndMs:null,firstAudioAfterVadEndMs:row.firstAudioMs!==undefined&&row.vadSpeechEndMs!==undefined?row.firstAudioMs-row.vadSpeechEndMs:null};row.inputPcmSha256=row.inputHasher.digest('hex');row.outputPcmSha256=row.outputHasher.digest('hex');delete row.inputHasher;delete row.outputHasher;row.finalScreen=structuredClone(this.snapshot);row.finalRecommendationList=this.list.map(publicOption);row.finalProducts=(['product','fit'].includes(this.snapshot.panel)?[{id:this.snapshot.productId,variantId:this.snapshot.variantId}]:this.snapshot.cards).map(publicOption);}
 async turn(index,definition,asset,background,next){const row=this.newRow(index,definition);row.asset={sha256:asset.sha256,segments:asset.segments,sourceDurationMs:asset.ms,markedPauses:asset.pauses,voice:this.record.voice,rate:this.record.rate};if(this.closed){row.endReason='not-delivered-socket-closed';this.finish(row);return;}const stream=this.pump.play(asset,row,background);await stream.ended;const deadline=clock()+35000;await this.settle(row,deadline,next?.bargeAfterFirstAudioMs);if(next?.bargeAfterFirstAudioMs)row.nextBargeTargetMs=row.firstAudioMs===undefined?null:row.firstAudioMs+next.bargeAfterFirstAudioMs;this.finish(row);this.current=null;}
 async close(){this.pump?.stop();await this.pumpPromise;if(this.ws&&this.ws.readyState!==3){const closed=new Promise(r=>this.ws.once('close',r));this.ws.close();await Promise.race([closed,sleep(1000)]);}this.record.clientMessageTypes=this.clientMessageTypes;this.record.microphonePacing=this.pump?.jitter;this.record.events=this.events;this.record.imageFetch=Object.fromEntries(await Promise.all([...this.imageCache].map(async([url,p])=>[url,await p])));}
}

async function prepare(record,scenario){const assets=[];for(const t of scenario.turns){const asset=await utteranceAsset(t.text,record.voice,record.rate),background=t.backgroundSpeech?await utteranceAsset(t.backgroundSpeech,voices[(record.voiceIndex+1)%voices.length],190):undefined;assets.push({asset,background});}record.baselineRms=assets[0]?.asset.rms||.08;return assets;}
async function conversation(record,scenario){record.startedAt=new Date().toISOString();record.startedMs=clock();const assets=await prepare(record,scenario),client=new VoiceClient(record);try{await client.open();await client.greeting();for(const [i,t]of scenario.turns.entries()){await client.turn(i,t,assets[i].asset,assets[i].background,scenario.turns[i+1]);console.log(JSON.stringify({voice:record.voice,scenario:scenario.id,turn:i+1,heard:record.turns.at(-1).heard,said:record.turns.at(-1).said,endReason:record.turns.at(-1).endReason}));}}catch(error){record.infrastructureError={message:error.message,atMs:clock()};for(let i=record.turns.length;i<scenario.turns.length;i++)record.turns.push({index:i,customer:scenario.turns[i].text,heard:'',said:'',screenChanges:[],timing:{firstAudioAfterSpeechEndMs:null},interruptedCount:0,endReason:'not-delivered-infrastructure-error'});}finally{await client.close();record.finishedAt=new Date().toISOString();record.finishedMs=clock();await save();}}

// V19 is serial so the real local wake service has one foreground owner. No
// attention claim or wake test is allowed to replace the shopper's main server.
async function silenceConversation(record,scenario){record.startedAt=new Date().toISOString();const [prepared]=await prepare(record,scenario),asset=await wakeAsset(prepared.asset);const events=[];let wakeDetected=false,pump,ws,client;
 try{let readyResolve,wakeResolve;const ready=new Promise(r=>readyResolve=r),wake=new Promise(r=>wakeResolve=r);ws=new WebSocket(base.replace('http','ws')+'/api/wake',{origin:base});ws.on('open',()=>ws.send(JSON.stringify({type:'attention',focused:true})));ws.on('message',raw=>{const e=JSON.parse(raw);events.push({atMs:clock(),event:e});if(e.type==='ready')readyResolve();if(e.type==='wake'){wakeDetected=true;wakeResolve();}});ws.on('error',error=>events.push({atMs:clock(),error:error.message}));let timer;try{await Promise.race([ready,new Promise((_,j)=>timer=setTimeout(()=>j(Error('Wake ready timeout')),15000))]);}finally{clearTimeout(timer)}
  const row={index:0,customer:'Hey LIMI',heard:'',said:'',microphoneEvents:[],screenChanges:[],inputPcmBytes:0,sourceDurationMs:asset.ms,assetSha256:asset.sha256,markedPauses:asset.pauses};record.turns.push(row);pump=new MicrophonePump({wake:true,noisy:record.noisy,baselineRms:asset.rms,send:data=>{const bytes=ArrayBuffer.isView(data)?Buffer.from(data.buffer,data.byteOffset,data.byteLength):Buffer.from(data);if(ws.readyState===1){ws.send(bytes);row.inputPcmBytes+=bytes.length;}}});const running=pump.start();await pump.play(asset,row).ended;await Promise.race([wake,sleep(8000)]);pump.stop();await running;ws.close();row.wakeDetected=wakeDetected;row.wakeEvents=events;
  const start=row.speechEndMs??clock();row.silenceStartMs=start;
  if(wakeDetected){client=new VoiceClient(record);await client.open();await client.greeting();client.current=null;await sleep(Math.max(0,start+20000-clock()));row.silenceEndMs=clock();row.finalScreen=structuredClone(client.snapshot);row.silenceEvents=client.events.filter(e=>e.atMs>=start);row.saidReplies=[];let spoken='';for(const event of client.events.filter(e=>e.type==='server')){if(event.event.type==='output')spoken=event.event.fullText??(spoken+(event.event.text||''));if(event.event.type==='done'&&spoken){row.saidReplies.push(spoken);spoken='';}}if(spoken)row.saidReplies.push(spoken);row.said=row.saidReplies.join('\n');row.firstAudioMs=record.greeting?.firstAudioMs;row.outputAudioBytes=record.greeting?.outputAudioBytes;row.interruptedCount=client.events.filter(e=>e.type==='server'&&e.event.type==='interrupted').length;row.timing={firstAudioAfterSpeechEndMs:row.firstAudioMs!==undefined?row.firstAudioMs-start:null};}else{await sleep(Math.max(0,start+20000-clock()));row.silenceEndMs=clock();row.finalScreen={screen:'home',panel:null,cards:[]};}
 }catch(error){record.infrastructureError={message:error.message,atMs:clock()};}finally{pump?.stop();ws?.close();await client?.close();record.finishedAt=new Date().toISOString();record.finishedMs=clock();await save();console.log(JSON.stringify({voice:record.voice,scenario:scenario.id,wakeDetected,observed:true}));}}

await save();console.log('RESULTS '+output);
const lanes=voices.map((voice,voiceIndex)=>scenarios.map((scenario,scenarioIndex)=>{const record={id:scenario.id,voice,voiceIndex,expectedCustomerLines:scenario.turns.length,rate:(Math.floor(scenarioIndex/2)+voiceIndex)%2?210:170,noisy:!!((scenarioIndex+voiceIndex)%2),turns:[]};results.conversations.push(record);return{record,scenario};}));
await save();
if(process.argv.includes('--prepare-only')){await Promise.all(lanes.map(async lane=>{for(const {record,scenario}of lane){await prepare(record,scenario);console.log('PREPARED',record.voice,scenario.id);}}));results.preparationCompletedAt=new Date().toISOString();await save();console.log('PREPARED_RESULTS '+output);process.exit(0);}
await Promise.all(lanes.map(async lane=>{for(const {record,scenario}of lane)if(!scenario.wakeSilence)await conversation(record,scenario);}));
for(const lane of lanes)for(const {record,scenario}of lane)if(scenario.wakeSilence)await silenceConversation(record,scenario);
results.inputPath.typedCustomerMessagesSent=results.conversations.reduce((n,c)=>n+(c.clientMessageTypes?.text||0),0);results.finishedAt=new Date().toISOString();results.finishedMs=clock();await save();console.log('RESULTS '+output);console.log('RECORDED '+results.conversations.length+' conversations; no grades assigned.');
