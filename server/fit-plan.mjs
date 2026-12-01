import{publicVariantTitle}from'./variant-finish.mjs';
import{calculateFit}from'../shared/fit.mjs';
export class FitPlan{
 constructor(adviser){this.adviser=adviser;this.current=null;this.pending=null;this.referenceAsked=false;}
 missing(args,key,clarification){this.current=null;this.pending={...args,needsMeasurement:key};return{pending:true,needsMeasurement:key,clarification,events:[{type:'ui',action:'close'},{type:'ui',action:'product',productId:args.productId,variantId:args.variantId}],displayedNumbers:null};}
 show(args={}, {allowCustomDrop=false}={}){
  const id=args.productId||this.adviser.visible.length===1&&this.adviser.visible[0].id,p=this.adviser.products.find(p=>p.id===id);
  if(!p)return{clarification:'Which light would you like to check?'};
  if(p.kioskEligible===false)return{clarification:'This is not a ceiling-suspended fitting. Its body dimensions and mounting position need checking instead.'};
  const selectedId=args.variantId||this.adviser.selected?.get(id)||this.adviser.visible.find(p=>p.id===id)?.variantId,options=this.adviser.variants.filter(v=>v.id===id);
  const v=selectedId?options.find(v=>v.variantId===selectedId):options[0];
  if(v?.mounting&&v.mounting!=='ceiling'||!v?.mounting&&['Wall lights','Floor lamps','Table lamps','LED bulbs'].includes(p.category))return{clarification:'This option is not a ceiling-suspended fitting. Its body dimensions and mounting position need checking instead.'};
  if(!v)return{clarification:'Which listed size or option would you like to check?'};
  if(!selectedId&&new Set(options.map(v=>v.minInstalledDropCm)).size>1)return{clarification:'Which size would you like to check? The listed minimum drop differs by size.'};
  const ceiling=args.ceilingCm??this.adviser.constraints.ceilingHeightCm??null;
  const request={...args,productId:id,variantId:v.variantId};
  if(ceiling==null)return this.missing(request,'ceilingHeightCm','What is the ceiling height, and is it measured or estimated?');
  if(!Number.isFinite(ceiling)||ceiling<20)return{error:'A valid ceiling measurement is required.'};
  const drop=allowCustomDrop?(args.dropCm??v.minInstalledDropCm??null):(v.minInstalledDropCm??null);
  if(drop!=null&&(!Number.isFinite(drop)||drop<=0))return{error:'A valid installed drop is required.'};
  if(drop!=null&&((v.minInstalledDropCm!=null&&drop<v.minInstalledDropCm)||(v.maxInstalledDropCm!=null&&drop>v.maxInstalledDropCm)))return{clarification:'That adjustment is outside the listed permitted drop range.'};
  if(drop!=null&&drop>=ceiling)return{clarification:'That drop reaches floor level. Choose a shorter permitted drop or another fitting.'};
  const placement=args.placement||this.adviser.constraints.placement||'room';
  if(!['room','table','walkway'].includes(placement))return{error:'Unknown placement.'};
  const table=args.tableHeightCm??this.adviser.constraints.tableHeightCm??null;
  const referenceTable=placement==='table'&&table==null?75:null;const illustratedTable=table??referenceTable;
  if(placement==='table'&&drop!=null&&ceiling-drop<=illustratedTable)return{clarification:'That drop reaches the table surface. Choose a higher permitted position.'};
  const heightType=args.heightType||(ceiling===this.adviser.constraints.ceilingHeightCm?this.adviser.constraints.heightType:'known')||'known';
  this.adviser.constraints={...this.adviser.constraints,ceilingHeightCm:ceiling,heightType,placement,...(table!=null?{tableHeightCm:table}:{})};
  const metrics={minDropCm:v.minInstalledDropCm,maxDropCm:v.maxInstalledDropCm,heightCm:v.bodyHeightCm,widthCm:v.widthCm,lengthCm:v.lengthCm,depthCm:v.depthCm,spanCm:v.sideWidthCm,fixedMount:v.fixedMount,...(referenceTable?{referenceTableHeightCm:referenceTable}:{})};
  const fit={productId:id,variantId:v.variantId,variantTitle:publicVariantTitle(v),price:v.price,ceilingCm:ceiling,dropCm:drop,placement,heightType,tableHeightCm:table,tableHeightType:referenceTable?'reference':this.adviser.constraints.tableHeightType||'known',metrics};
  const computed=calculateFit(fit);this.current=fit;this.pending=null;
  return{events:[{type:'ui',action:'close'},{type:'ui',action:'fit',...fit}],displayedNumbers:{...computed.displayedNumbers,priceGBP:v.price},assumptions:computed.assumptions,minimumInstalledDropCm:v.minInstalledDropCm,evidence:v.dropEvidence,verdict:'Height illustration only. Installation suitability and other dimensions are not certified.'};
 }
 adjust({direction,amountCm,to,nudge=false}={}){if(!this.current)return{clarification:this.pending?.needsMeasurement==='tableHeightCm'?'What is the actual table height in centimetres?':'Which fitting and ceiling height would you like to check first?'};const min=this.current.metrics.minDropCm,max=this.current.metrics.maxDropCm;let drop;if(to==='minimum')drop=min;else if(to==='maximum')drop=max;else{if(!['raise','lower'].includes(direction)||!Number.isFinite(amountCm)||amountCm<=0)return{clarification:'By how many centimetres would you like to raise or lower it?'};if(this.current.dropCm==null)return{clarification:'The current installed drop is not confirmed.'};drop=this.current.dropCm+(direction==='raise'?-amountCm:amountCm);}if(nudge&&drop!=null)drop=Math.min(max??Infinity,Math.max(min??0,drop));if(drop==null)return{clarification:'That permitted adjustment limit is not listed.'};if(drop===this.current.dropCm)return{clarification:direction==='raise'||to==='minimum'?'It is already at the shortest listed drop of '+drop+' centimetres; it cannot be raised further.':'It is already at the longest listed drop of '+drop+' centimetres; it cannot be lowered further.'};return this.show({...this.current,dropCm:drop},{allowCustomDrop:true});}
}
