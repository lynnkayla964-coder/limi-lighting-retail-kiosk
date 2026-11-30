class WakeMic extends AudioWorkletProcessor{
 constructor(){super();this.pcm=new Int16Array(1600);this.offset=0;this.phase=0;this.sum=0;this.count=0;}
 process(inputs){const a=inputs[0]?.[0];if(a){for(let i=0;i<a.length;i++){this.sum+=a[i];this.count++;this.phase++;if(this.phase>=sampleRate/16000){this.phase-=sampleRate/16000;this.pcm[this.offset++]=Math.max(-32768,Math.min(32767,Math.round(this.sum/this.count*32767)));this.sum=0;this.count=0;if(this.offset===this.pcm.length){this.port.postMessage(this.pcm);this.offset=0;}}}}return true;}}
registerProcessor('local-wake-mic',WakeMic);
