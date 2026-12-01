class MicProcessor extends AudioWorkletProcessor{
 constructor(){super();this.samples=[];this.phase=0;this.voicedMs=0;this.quietMs=0;this.speaking=false;}
 process(inputs){const input=inputs[0]?.[0];if(input){let power=0;for(const x of input)power+=x*x;const ms=input.length/sampleRate*1000;const voiced=Math.sqrt(power/input.length)>.012;
 if(voiced){this.voicedMs+=ms;this.quietMs=0;if(!this.speaking&&this.voicedMs>=80){this.speaking=true;this.port.postMessage({type:'speech_start'});}}
 else{this.voicedMs=0;if(this.speaking){this.quietMs+=ms;if(this.quietMs>=1200){this.speaking=false;this.quietMs=0;this.port.postMessage({type:'speech_end'});}}}
 const ratio=sampleRate/16000;for(let i=0;i<input.length;i++){this.phase++;if(this.phase>=ratio){this.phase-=ratio;this.samples.push(Math.max(-32768,Math.min(32767,Math.round(input[i]*32767))));}}if(this.samples.length>=1600){const data=new Int16Array(this.samples);this.port.postMessage(data.buffer,[data.buffer]);this.samples=[];}}
 return true;
 }}registerProcessor('mic-processor',MicProcessor);
