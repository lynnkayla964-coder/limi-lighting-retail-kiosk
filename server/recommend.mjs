// Suitability rules operate on verified, variant-specific facts only.
export function recommend(variants,brief={}){
 const numeric=['budget','ceilingHeightCm','minClearanceCm','maxWidthCm','maxLengthCm','requiredLumens'];
 for(const k of numeric)if(brief[k]!=null&&(!Number.isFinite(brief[k])||brief[k]<=0))throw Error(`Invalid ${k}`);
 const missing=['room','use','placement'].filter(k=>!brief[k]);
 if(!brief.ceilingHeightCm)missing.push('ceilingHeightCm');
 const evaluated=variants.map(v=>{
 const rejected=[],checks=[],reasons=[];let score=0;const ceilingMounted=!v.mounting||v.mounting==='ceiling';if(ceilingMounted&&brief.ceilingHeightCm&&v.minInstalledDropCm!=null&&v.minInstalledDropCm>=brief.ceilingHeightCm)rejected.push('The minimum installed drop reaches floor level');
 if(brief.budget&&v.price>brief.budget)rejected.push('Over budget');
 if(!v.available)rejected.push('Not listed as available');
 for(const [key,limit]of[['widthCm','maxWidthCm'],['lengthCm','maxLengthCm']])if(brief[limit]){if(v[key]==null)checks.push(`Confirm ${key}`);else if(v[key]>brief[limit])rejected.push(`${key} exceeds the supplied space limit`);else{score+=20;reasons.push(`${key} ${v[key]} cm is within the supplied ${brief[limit]} cm limit`);}}
 if(ceilingMounted&&brief.ceilingHeightCm&&brief.minClearanceCm){if(!['measured','known'].includes(brief.heightType))checks.push('Confirm estimated ceiling height');if(v.minInstalledDropCm==null)checks.push('Confirm total installed drop');else{const clearance=brief.ceilingHeightCm-v.minInstalledDropCm;if(clearance<brief.minClearanceCm)rejected.push('Cannot achieve the supplied clearance even at minimum drop');else{score+=30;reasons.push(`At minimum drop, calculated floor clearance is ${clearance} cm; supplied target is ${brief.minClearanceCm} cm`);}}}
 if(ceilingMounted&&!brief.minClearanceCm)checks.push('Confirm placement and installation clearance target with staff');
 if(brief.requiredLumens){if(v.lumens==null)checks.push('Light output is unverified; cannot confirm sufficient illumination');else if(v.lumens<brief.requiredLumens)rejected.push('Below the supplied light-output requirement');else{score+=25;reasons.push('Meets the supplied light-output requirement');}}
 else checks.push('Confirm lighting performance for room size and use');
 if(brief.shape&&v.shape===brief.shape){score+=15;reasons.push('Matches the requested silhouette');}
 if(brief.style&&v.styles?.includes(brief.style)){score+=10;reasons.push('Matches the requested style');}
 if(brief.finish&&v.finish?.toLowerCase().includes(brief.finish.toLowerCase())){score+=3;reasons.push('Preferred finish');}
 return {...v,score,reasons,checks,rejected,status:rejected.length?'excluded':checks.length||missing.length?'needs-confirmation':'meets-supplied-constraints'};
 });
 return {missing,results:evaluated.filter(v=>v.status!=='excluded').sort((a,b)=>a.checks.length-b.checks.length||b.score-a.score||a.price-b.price),excluded:evaluated.filter(v=>v.status==='excluded')};
}
