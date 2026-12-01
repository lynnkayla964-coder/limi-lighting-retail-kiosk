// Treat a ceiling measurement as a fact, never a fit decision. The fit view
// supplies its own verified numerical read-out when a calculation is requested.
export function unverifiedFitClaim(value=''){
 const clauses=String(value).replace(/(\d)\.(?=\d)/g,'$1·').split(/[.!?;]|\b(?:but|however|although)\b/i);
 return clauses.some(clause=>{
  if(/\b(?:can|could|will)\s+help\s+(?:you\s+)?(?:find|source|look for)\b/i.test(clause))return false;
  if(/\b(?:cannot|can't|unable to)\s+(?:yet\s+)?(?:confirm|verify|assess|say|tell)\b|\bwhether\b/i.test(clause))return false;
  return /\b(?:fit|fits|work|works|suitable|suited|perfect|accommodate)\b.{0,90}\b(?:ceilings?|height|headroom|clearance|walkway|metres?|meters?|bathroom|shower|outdoors?)\b/i.test(clause)||/\b(?:ceiling|height)\b.{0,45}\b(?:fits?|works?|suitable|perfect)\b/i.test(clause)||/\b(?:plenty|enough|ample|sufficient|safe)\b.{0,25}\b(?:headroom|clearance)\b/i.test(clause)||/\b(?:won't|will not)\b.{0,30}\b(?:bang|hit)\b.{0,15}\bhead\b/i.test(clause);
 });
}

export function safeFitReply({ceilingHeightCm,heightType,baseReply=''}={}){
 const base=String(baseReply).trim();
 if(base&&!/^Answer the shopper/i.test(base)&&!unverifiedFitClaim(base)&&!base.includes('?'))return base;
 const lead=ceilingHeightCm?`Your ${heightType==='estimated'?'estimated ':''}${Number((ceilingHeightCm/100).toFixed(3))} metre ceiling is noted; installation clearance still needs checking.`:'Installation clearance still needs checking.';
 const candidate=!/^Answer the shopper/i.test(base)?base.match(/[^.!?]*\?/g)?.at(-1)?.trim():null;const question=candidate&&!unverifiedFitClaim(candidate)?candidate:null;
 return lead+' '+(question||'Staff should confirm the fitting’s installed drop and placement.');
}

export function withoutRepeatedQuestions(value=''){
 const text=String(value),protectedText=text.replace(/(\d)\.(?=\d)/g,'$1·'),seen=new Set();let cursor=0,out='',repeated=false;
 for(const match of protectedText.matchAll(/[^.!?]*\?/g)){
  const key=match[0].normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  if(seen.has(key)){out+=text.slice(cursor,match.index);cursor=match.index+match[0].length;repeated=true;}
  else{seen.add(key);out+=text.slice(cursor,match.index+match[0].length);cursor=match.index+match[0].length;}
 }
 return{text:(out+text.slice(cursor)).replace(/\s+/g,' ').trim(),repeated};
}

// Do not ask for the numerical ceiling measurement after the shopper supplied it.
// A question about measurement confidence or a product's drop remains valid.
export function withoutKnownCeilingQuestion(value='',constraints={}){
 if(!constraints.ceilingHeightCm)return{text:String(value),removed:false};let removed=false;
 const text=String(value).replace(/(\d)\.(?=\d)/g,'$1·').replace(/[^.!?]*\?/g,q=>{
  const asking=/\bhow high\b.{0,35}\b(?:ceiling|room)\b|\b(?:what|have|know|tell|give|share)\b.{0,45}\b(?:your |the )?ceiling(?:'s)? height\b|\bceiling height\b.{0,25}\b(?:is|have|know)\b/i.test(q);
  if(asking&&!/\b(?:measured|estimate|estimated|minimum|maximum|drop|fixture|fitting)\b/i.test(q)){removed=true;return''}return q;
 }).replaceAll('·','.').replace(/\s+/g,' ').trim();return{text,removed};
}

export function wrongDisplayedCount(text='',products=[]){
 const words={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twenty:20};
 const claim=String(text).match(/\b(?:put|showing|shown|displayed|brought up)\s+(?:you\s+)?(one|two|three|four|five|six|seven|eight|nine|ten|twenty|\d{1,2})\s+(?:(?:lights?|options?|products?|choices?)\b|on (?:the )?screen\b)/i);
 return !!claim&&(Number(claim[1])||words[claim[1].toLowerCase()])!==products.length;
}
