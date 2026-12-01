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
