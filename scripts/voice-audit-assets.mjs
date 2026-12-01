import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,stat,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
const run=promisify(execFile);
export const INPUT_RATE=24000;
export const assetRoot=resolve('work/voice-assets');
export const voices=['Daniel','Moira','Samantha'];
export function rms(pcm){let sum=0;for(let i=0;i<pcm.length;i+=2){const x=pcm.readInt16LE(i)/32768;sum+=x*x;}return Math.sqrt(sum/(pcm.length/2));}
const exists=async path=>{try{return(await stat(path)).size>0}catch{return false}};
const hash=value=>createHash('sha256').update(value).digest('hex');
export async function speechAsset(text,voice,rate){
 await mkdir(assetRoot,{recursive:true});const key=hash(JSON.stringify({v:1,text,voice,rate})),path=assetRoot+'/'+key+'.pcm';
 if(!await exists(path)){
  const wav=assetRoot+'/'+key+'.wav',input=assetRoot+'/'+key+'.txt';await writeFile(input,text);
  await run('/usr/bin/say',['-v',voice,'-r',String(rate),'-o',wav,'--file-format=WAVE','--data-format=LEI16@24000','-f',input],{timeout:60000});
  await run('/opt/homebrew/bin/ffmpeg',['-v','error','-y','-i',wav,'-af','silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse','-ar','24000','-ac','1','-f','s16le',path],{timeout:60000});
  await unlink(wav);await unlink(input);
 }
 const pcm=await readFile(path);return{path,pcm,samples:pcm.length/2,ms:pcm.length/2/INPUT_RATE*1000,rms:rms(pcm),sha256:hash(pcm)};
}
export async function utteranceAsset(text,voice,rate){
 const parts=text.split(/…|\.{3}/).map(x=>x.trim()).filter(Boolean),segments=[];for(const part of parts)segments.push(await speechAsset(part,voice,rate));
 const buffers=[],pauses=[];let samples=0;for(const [i,part]of segments.entries()){if(i){pauses.push({startMs:samples/24,durationMs:800});const silence=Buffer.alloc(INPUT_RATE*.8*2);buffers.push(silence);samples+=silence.length/2;}buffers.push(part.pcm);samples+=part.samples;}
 const pcm=Buffer.concat(buffers);return{pcm,samples:pcm.length/2,ms:pcm.length/48,rms:rms(pcm),sha256:hash(pcm),segments:segments.map(({pcm,...s})=>s),pauses};
}
export async function wakeAsset(asset){
 const source=assetRoot+'/'+asset.sha256+'-joined.pcm',path=assetRoot+'/'+asset.sha256+'-16000.pcm';
 if(!await exists(path)){await writeFile(source,asset.pcm);await run('/opt/homebrew/bin/ffmpeg',['-v','error','-y','-f','s16le','-ar','24000','-ac','1','-i',source,'-ar','16000','-ac','1','-f','s16le',path],{timeout:60000});await unlink(source);}
 const pcm=await readFile(path);return{...asset,pcm,samples:pcm.length/2,ms:pcm.length/32,rms:rms(pcm),sha256:hash(pcm)};
}
export async function shopBed(){
 await mkdir(assetRoot,{recursive:true});const path=assetRoot+'/synthetic-shop-babble-v1.pcm';
 if(!await exists(path)){
  const lines=['Do you prefer this one? There is another over there. Thanks, let us have a look.','That looks lovely. I think the round one is quite nice. What do you think?','We are just looking around today. Let us check the next aisle.'];
  const parts=[];for(let i=0;i<voices.length;i++)parts.push(await speechAsset(lines[i],voices[i],170));
  const args=['-v','error','-y'];for(const part of parts)args.push('-f','s16le','-ar','24000','-ac','1','-i',part.path);
  args.push('-filter_complex','[0:a]highpass=f=180,lowpass=f=3500[a];[1:a]adelay=700,highpass=f=180,lowpass=f=3500[b];[2:a]adelay=1400,highpass=f=180,lowpass=f=3500[c];[a][b][c]amix=inputs=3:duration=longest:normalize=1,aecho=0.6:0.2:60|120:0.25|0.12[out]','-map','[out]','-ar','24000','-ac','1','-f','s16le',path);
  await run('/opt/homebrew/bin/ffmpeg',args,{timeout:60000});
 }
 const pcm=await readFile(path);return{pcm,rms:rms(pcm),sha256:hash(pcm),kind:'macOS-say three-speaker synthetic shop babble; filtered/reverberated with FFmpeg'};
}
