import{publicVariantTitle}from'./variant-finish.mjs';
import{variantOptions}from'../shared/variant-options.mjs';
import{finishMatches,finishKey,selectionKey,optionDisplayName,normaliseShape}from'../shared/selection.mjs';
import{recommend}from'./recommend.mjs';
const missingPhoto='/catalogue/option-photo-unavailable.svg';
const numbers=['pendantCount','budget','minPrice','ceilingHeightCm','tableHeightCm','tableLengthCm','tableWidthCm','minClearanceCm','maxWidthCm','maxLengthCm','requiredLumens'];
const strings=['room','use','productType','placement','heightType','tableHeightType','shape','style','finish','referenceProductId','environment','profile','scale','colourScheme','lightingTone','brightnessPreference','selectionMode'];
const lists=['excludedFinishes','excludedShapes','excludedStyles','excludedProductIds','excludedMaterials'];
export function validUse(value){return typeof value==='string'&&!/^(?:(?:linear|round|small|large)\s+)?(?:chandeliers?|pendants?|ceiling lights?|wall lights?|floor lamps?|table lamps?)$/i.test(value.trim());}
export function mergeConstraints(current={},patch={}){
 const out={...current};if(typeof patch.requiresIpRating==='boolean')out.requiresIpRating=patch.requiresIpRating;
 for(const k of [...numbers,...strings]){
  if(patch[k]===null){delete out[k];continue;}
  if(numbers.includes(k)){if(Number.isFinite(patch[k])&&patch[k]>0)out[k]=patch[k];continue;}
  if(typeof patch[k]!=='string'||!patch[k].trim())continue;
  let value=patch[k].trim().slice(0,160);
  if(k==='use'&&!validUse(value)){out.productType=value;if(!validUse(out.use))delete out.use;continue;}
  if(k==='placement'){if(/table|island/i.test(value))value='table';else if(/walkway|passage|corridor/i.test(value))value='walkway';else if(/room|open floor/i.test(value))value='room';else continue;}
  if(k==='heightType'&&!['measured','known','estimated','unknown'].includes(value))continue;
  if(k==='shape'){value=normaliseShape(value);if(!value)continue;}
  out[k]=value;
 }
 for(const k of lists){if(patch[k]===null){delete out[k];continue;}if(Array.isArray(patch[k]))out[k]=[...new Set([...(current[k]||[]),...patch[k].filter(v=>typeof v==='string').map(v=>v.trim().slice(0,160)).filter(Boolean)])].slice(0,200);}
 if(out.finish&&out.excludedFinishes?.some(f=>finishMatches(out.finish,f)))delete out.finish;
 if(out.shape&&out.excludedShapes?.some(s=>normaliseShape(s)===out.shape))delete out.shape;
 return out;
}
function safeReason(reason,p,v){let conflict=false;const selected=variantOptions(p.variants?.find(x=>x.id===v.variantId));for(const[o,i]of(p.options||[]).map((o,i)=>[o,i]))if(/glass|shade|colour|color|finish/i.test(o.name))for(const other of o.values||[])if(other!==selected[i]&&finishKey(other).length>=4&&finishKey(reason).includes(finishKey(other))&&!finishKey(selected[i]).includes(finishKey(other)))conflict=true;
 if(conflict||/\b(?:will fit|fits your|adjusted to fit|suitable for your|safe|ideal|provides good light|bright enough)\b/i.test(reason))return `${v.variant} is a source-listed option; installation clearance and light output need confirmation.`;
 return String(reason).slice(0,600);
}
export class AdviserActions{
 constructor({products,variants}){Object.assign(this,{products,variants});this.constraints={};this.visible=[];this.seen=new Set();this.selected=new Map();this.moreOnly=false;}
 optionsFor(id,constraints=this.constraints){return recommend(this.variants,constraints).results.filter(v=>v.id===id&&(!constraints.finish||finishMatches(v.finish,constraints.finish)));}
 resultFor(p,v,reason){return{id:p.id,key:selectionKey(p.id,v.variantId),displayName:optionDisplayName(p,v),category:v.category,reason:safeReason(reason,p,v),checks:v.checks||[],status:v.status,variantId:v.variantId,variantTitle:publicVariantTitle(v),verifiedFinish:v.finish,finishEvidence:v.finishEvidence,price:v.price,image:p.variantImages?.[v.variantId]||missingPhoto,imageVerified:!!p.variantImages?.[v.variantId]};}
 show({products=[],constraints={},comparison=false,allowMissingPhoto=false,limit=3}={}){
  this.constraints=mergeConstraints(this.constraints,constraints);
  const effective=this.moreOnly?mergeConstraints(this.constraints,{excludedProductIds:[...new Set([...(this.constraints.excludedProductIds||[]),...this.seen])] }):this.constraints;
  const assessment=recommend(this.variants,effective),result=[],omitted=[];
  for(const request of products){if(result.length===Math.min(40,Math.max(1,limit)))break;const id=String(request.id),p=this.products.find(x=>x.id===id);if(!p||typeof request.reason!=='string')continue;
   const options=assessment.results.filter(v=>v.id===id&&(!effective.finish||finishMatches(v.finish,effective.finish)));if(!options.length)continue;
   const wanted=request.variantId?String(request.variantId):null;
   const current=this.selected.get(id);
   const ranked=[...options].sort((a,b)=>b.score-a.score||a.checks.length-b.checks.length||Number(!!p.variantImages?.[b.variantId])-Number(!!p.variantImages?.[a.variantId])||p.variants.findIndex(v=>v.id===a.variantId)-p.variants.findIndex(v=>v.id===b.variantId));
   const v=wanted?ranked.find(v=>v.variantId===wanted):ranked.find(v=>v.variantId===current)||ranked[0];if(!v)continue;
   if(result.some(r=>comparison?r.key===selectionKey(id,v.variantId):r.id===id))continue;
   if(!allowMissingPhoto&&!p.variantImages?.[v.variantId]&&p.variantImages!==undefined){omitted.push({id,variantId:v.variantId,reason:'No verified exact-option photo'});continue;}
   const rec=this.resultFor(p,v,request.reason);rec.eligibleVariants=options.map(v=>({id:v.variantId,name:publicVariantTitle(v),price:v.price,shape:v.shape}));result.push(rec);
  }
  if(result.length){this.visible=result;for(const r of result){this.seen.add(r.id);this.selected.set(r.id,r.variantId);}this.moreOnly=false;}
  return{confirmedBrief:this.constraints,products:result,omitted,presentationOrder:result.map((p,i)=>({position:i+1,id:p.id,variantId:p.variantId,name:p.displayName,variant:p.variantTitle})),...(!result.length?{unchanged:true,suppressed:!!omitted.length,clarification:omitted.length?'The requested exact options have no verified photos. Choose other source-verified options; do not pretend these images were displayed.':'No new matching catalogue options were displayed. Keep the current screen. Explain the remaining constraints and ask which preference to reconsider. Do not claim new lights are visible.'}:{}),missing:assessment.missing,excluded:assessment.excluded.map(v=>({id:v.id,variantId:v.variantId,reasons:v.rejected}))};
 }
 restore({products=[],constraints={},seenProductIds=[]}={}){this.constraints=mergeConstraints(this.constraints,constraints);this.visible=products.filter(p=>this.products.some(x=>x.id===p.id)).slice(0,10).map(p=>({...p,key:selectionKey(p.id,p.variantId),checks:Array.isArray(p.checks)?p.checks:[]}));for(const id of[...seenProductIds,...this.visible.map(p=>p.id)])this.seen.add(id);for(const p of this.visible)if(p.variantId)this.selected.set(p.id,p.variantId);}
 select(id,variantId){const p=this.products.find(p=>p.id===id),v=this.variants.find(v=>v.id===id&&v.variantId===variantId);if(!p||!v)return null;this.selected.set(id,variantId);const checked=recommend([v],this.constraints);const assessed=checked.results[0]||checked.excluded[0];for(const current of this.visible.filter(r=>r.id===id&&(this.visible.filter(x=>x.id===id).length===1||r.variantId===variantId)))Object.assign(current,this.resultFor(p,assessed,'The selected source-listed option.'),{checks:[...(assessed.checks||[]),...(assessed.rejected||[])]});return p.variants.find(v=>v.id===variantId);}
 focus(id,variantId){if(id!==null&&!this.visible.some(p=>p.id===id&&(!variantId||p.variantId===variantId)))return{error:'This option is not in the displayed results.'};return{productId:id,...(variantId?{variantId}:{})};}
 refine({action,targetId,position,finish,maxPrice,variantId}={}){
  const target=targetId?this.visible.find(p=>p.id===targetId&&(!variantId||p.variantId===variantId)):Number.isInteger(position)?this.visible[position-1]:this.visible.length===1?this.visible[0]:null;
  if(!['finish','cheaper'].includes(action))return{products:[],error:'Unsupported refinement.'};
  if(action==='finish'&&(!target||typeof finish!=='string'||!finish.trim()))return{products:[],clarification:'Which fitting and listed finish would you like?'};
  const next=mergeConstraints(this.constraints,action==='finish'?{finish:null}:{});let candidates=recommend(this.variants,next).results,comparisonPrice;
  if(action==='finish'){
   const p=this.products.find(p=>p.id===target.id),original=p.variants.find(v=>v.id===target.variantId),parts=variantOptions(original);const axes=(p.options||[]).map((o,i)=>({o,i})).filter(({o,i})=>/colou?r|finish|glass|shade|material/i.test(o.name)&&(o.values||p.variants.map(v=>variantOptions(v)[i])).some(v=>finishMatches(v,finish)));
   if(axes.length>1)return{products:[],clarification:'Do you mean the metal finish or the glass/shade colour?'};
   const axis=axes[0]?.i??-1;
   candidates=candidates.filter(v=>v.id===target.id&&finishMatches(axis>=0?variantOptions(p.variants?.find(x=>x.id===v.variantId))[axis]:v.finish,finish)&&(axis<0||parts.every((value,i)=>i===axis||variantOptions(p.variants?.find(x=>x.id===v.variantId))[i]===value)));
   const exact=candidates.filter(v=>finishKey(axis>=0?variantOptions(p.variants?.find(x=>x.id===v.variantId))[axis]:v.finish)===finishKey(finish));if(exact.length)candidates=exact;
   // A local option inspection must not become a permanent whole-session colour filter.
  }else{
   const prices=this.visible.map(p=>Number(p.price)).filter(n=>n>0),ceiling=Number.isFinite(maxPrice)?maxPrice:target?.price??prices.sort((a,b)=>a-b)[Math.floor(prices.length/2)];
   comparisonPrice=ceiling;if(!Number.isFinite(ceiling))return{products:[],clarification:'Which current option should I compare the price against?'};
   const reference=target||this.visible.find(p=>p.price===ceiling),family=reference&&this.products.find(p=>p.id===reference.id),original=reference&&this.variants.find(v=>v.id===reference.id&&v.variantId===reference.variantId),finish=next.finish||original?.finish;candidates=candidates.filter(v=>v.price<=ceiling*.9&&v.price>=ceiling*.5&&(!finish||finishMatches(v.finish,finish))&&(!family||(v.category||this.products.find(p=>p.id===v.id)?.category)===family.category&&this.products.find(p=>p.id===v.id)?.category===family.category)&&(!next.shape||v.shape===next.shape));
   candidates.sort((a,b)=>b.score-a.score||a.checks.length-b.checks.length||b.price-a.price);
  }
  const picked=[];for(const v of candidates){if(picked.some(p=>p.id===v.id))continue;picked.push(v);if(picked.length===3)break;}
  if(!picked.length)return{products:[],unchanged:true,clarification:action==='finish'?'That exact finish/size combination is not listed as available within the current constraints. Would you like another option?':'No cheaper source-listed option preserves the current requirements. Which preference can change?'};
  const recs=picked.map(v=>this.resultFor(this.products.find(p=>p.id===v.id),v,action==='finish'?`${v.variant} is the selected listed option.`:`A lower-priced option preserving the supplied requirements.`));
  for(const r of recs)if(!r.imageVerified&&action==='finish'){r.reason+=' A verified photo of this selected option is unavailable.';r.imageNotice='No verified photo for this selected finish.';}this.visible=action==='finish'?this.visible.map(old=>recs.find(r=>r.id===old.id)||old):recs;this.moreOnly=false;for(const r of recs){this.selected.set(r.id,r.variantId);this.seen.add(r.id);}return{confirmedBrief:this.constraints,products:recs,comparison:action==='cheaper'?undefined:false,priceComparison:action==='cheaper'?{below:comparisonPrice}:undefined};
 }
 compare(id,variantIds){const p=this.products.find(p=>p.id===id);if(!p||!Array.isArray(variantIds)||variantIds.length<2||variantIds.length>3)return{error:'Choose two or three listed options of one product.'};const values=variantIds.map(variantId=>this.variants.find(v=>v.id===id&&v.variantId===variantId));if(values.some(v=>!v)||new Set(variantIds).size!==variantIds.length)return{error:'The comparison contains unknown or duplicate options.'};const products=values.map(v=>{const assessment=recommend([v],this.constraints);const checked=assessment.results[0]||assessment.excluded[0];return{...this.resultFor(p,checked,'Source-listed option for comparison.'),checks:[...(checked.checks||[]),...(checked.rejected||[])]};});this.visible=products;return{products,comparison:true,confirmedBrief:this.constraints,presentationOrder:products.map((r,i)=>({position:i+1,id:r.id,variantId:r.variantId,name:r.displayName,variant:r.variantTitle}))};}
}
