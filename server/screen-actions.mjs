import{selectionKey,parseSelection,selectedProducts}from'../shared/selection.mjs';
export const screenActions=['shortlist','picks','browse','home','save','unsave','product','close','phone','staff','photo','scroll','reset'];
const categoryNames=['All lighting','All products','Chandeliers','Pendants','Ceiling lights','Wall lights','Table lamps','Floor lamps','LED bulbs'];
export function categoryName(value){if(!value)return'All lighting';const exact=categoryNames.find(c=>c.toLowerCase()===value.toLowerCase());if(exact)return exact;if(/pendant/i.test(value))return'Pendants';if(/chandelier/i.test(value))return'Chandeliers';if(/ceiling|flush/i.test(value))return'Ceiling lights';if(/wall/i.test(value))return'Wall lights';if(/floor lamp/i.test(value))return'Floor lamps';if(/table lamp/i.test(value))return'Table lamps';if(/^(all|everything)$/i.test(value))return'All lighting';return null;}
export class ScreenActions{
 constructor(adviser){this.adviser=adviser;this.saved=new Set();this.savedOptions=new Map();this.openVariantId=null;this.screen='home';this.category='All lighting';this.picks=[];this.openProductId=null;this.visibleIds=null;this.actual=null;this.lastDiscussed=null;}
 record(id,variantId){const p=this.adviser.products.find(p=>p.id===id);if(!p)return null;const variant=p.variants?.find(v=>v.id===variantId);return{...p,variantId:variant?.id,variantTitle:variant?.title,key:selectionKey(id,variant?.id)};}
 displayed(){
  if(this.actual?.panel==='product'&&this.actual.productId)return[this.record(this.actual.productId,this.actual.variantId)].filter(Boolean);
  if(this.openProductId)return[this.record(this.openProductId,this.openVariantId)].filter(Boolean);
  if(this.screen==='picks'&&this.adviser.visible.length>8&&!this.actual?.paged)return this.adviser.visible.map(r=>({...this.adviser.products.find(p=>p.id===r.id),...r}));
  if(this.actual?.cards)return this.actual.cards.map(r=>this.record(r.id,r.variantId)).filter(Boolean);
  if(this.visibleIds)return this.visibleIds.map(key=>{const p=parseSelection(key);return this.record(p.id,p.variantId||this.adviser.visible.find(r=>r.id===p.id)?.variantId)}).filter(Boolean);
  if(this.screen==='browse')return this.adviser.products.filter(p=>this.category==='All products'||(this.category==='All lighting'?p.kioskEligible!==false:p.category===this.category));
  if(this.screen==='shortlist')return selectedProducts(this.adviser.products,[...this.saved],Object.fromEntries(this.savedOptions));
  if(this.screen==='home'&&!this.adviser.visible.length)return[];
  return this.adviser.visible.map(r=>({...this.adviser.products.find(p=>p.id===r.id),...r}));
 }
 acknowledge(snapshot){const valid=r=>this.adviser.products.some(p=>p.id===r.id&&(!r.variantId||p.variants?.some(v=>v.id===r.variantId)));const cards=Array.isArray(snapshot.cards)?snapshot.cards.filter(valid).slice(0,30):null;const selected=this.record(snapshot.productId,snapshot.variantId);this.actual={screen:['home','picks','browse','shortlist'].includes(snapshot.screen)?snapshot.screen:this.screen,panel:snapshot.panel||null,productId:selected?.id,variantId:selected?.variantId,cards,paged:snapshot.paged===true,focused:cards?.find(r=>r.id===snapshot.focused?.id&&r.variantId===snapshot.focused?.variantId),fit:snapshot.fit};if(['home','picks','browse','shortlist'].includes(snapshot.screen))this.screen=snapshot.screen;if(snapshot.panel==='product'){this.openProductId=selected?.id||null;this.openVariantId=selected?.variantId||null;if(selected?.variantId)this.adviser.select?.(selected.id,selected.variantId);}else if(snapshot.panel!=='fit'){this.openProductId=null;this.openVariantId=null;}if(cards)this.visibleIds=cards.map(r=>selectionKey(r.id,r.variantId));if(Array.isArray(snapshot.saved)){this.saved=new Set(snapshot.saved.filter(key=>typeof key==='string'&&valid(parseSelection(key))));this.savedOptions=new Map(Object.entries(snapshot.savedOptions||{}).filter(([key,variantId])=>this.saved.has(key)&&valid({id:parseSelection(key).id,variantId})));}return this.snapshot();}
 snapshot(){return{screen:this.actual?.screen||this.screen,panel:this.actual?.panel||(this.openProductId?'product':null),productId:this.actual?.productId||this.openProductId,variantId:this.actual?.variantId||this.openVariantId,displayed:this.displayed().map((p,i)=>({position:i+1,id:p.id,variantId:p.variantId||p.selectedVariantId,name:p.name,variant:p.variantTitle})),saved:[...this.saved]};}
 restore(context={}){this.actual=null;if(Array.isArray(context.saved))this.saved=new Set(context.saved.filter(key=>{const r=parseSelection(key);return!!this.record(r.id,r.variantId)}));if(['home','browse','shortlist','picks'].includes(context.screen))this.screen=context.screen;if(context.category)this.category=categoryName(context.category)||'All lighting';this.savedOptions=new Map(Object.entries(context.savedOptions||{}).filter(([key,v])=>{const p=parseSelection(key);return this.adviser.products.find(x=>x.id===p.id)?.variants?.some(x=>x.id===v)}));this.picks=[...this.adviser.visible];if(context.productId){this.openProductId=context.productId;this.openVariantId=context.variantId||null;}}
 control(args={}){
  const{action,mode,direction}=args;if(!screenActions.includes(action))return{error:'Unsupported screen action.'};if(action==='picks'&&!this.picks.length&&!this.adviser.visible.length)return{clarification:'There are no previous lighting recommendations in this session.'};
  const displayed=args.scope==='shortlist'?selectedProducts(this.adviser.products,[...this.saved],Object.fromEntries(this.savedOptions)):this.displayed();let id=args.productId,variantId=args.variantId;
  if(Number.isInteger(args.position)){const item=displayed[args.position-1];if(!item)return{clarification:'That position is not on the current screen. Please choose one of the displayed options.'};id=item.id;variantId=item.variantId||item.selectedVariantId;}
  if(!id&&displayed.length===1){id=displayed[0].id;variantId=variantId||displayed[0].variantId||displayed[0].selectedVariantId;}
  if(!id&&this.openProductId){id=this.openProductId;variantId=variantId||this.openVariantId;}
  if(!id&&this.lastDiscussed&&['save','unsave'].includes(action)){id=this.lastDiscussed.id;variantId=variantId||this.lastDiscussed.variantId;}
  if(['save','unsave','product'].includes(action)&&!this.adviser.products.some(p=>p.id===id))return{clarification:'Which light do you mean? Please say its name or position.'};
  if(['save','unsave','product'].includes(action)&&!variantId){const options=displayed.filter(p=>p.id===id);if(options.length>1)return{clarification:'Which finish or size do you mean?'};variantId=options[0]?.variantId||this.adviser.selected?.get(id)||this.adviser.visible.find(p=>p.id===id)?.variantId;}
  if(variantId&&!this.adviser.products.find(p=>p.id===id)?.variants?.some(v=>v.id===variantId))return{clarification:'That option is not part of the displayed product. Please choose a listed size and finish.'};
  const event={type:'ui',action};if(['save','unsave','product'].includes(action)){event.productId=id;if(variantId)event.variantId=variantId;}
  if(action==='product'){this.openProductId=id;this.openVariantId=variantId||null;this.lastDiscussed={id,variantId};if(variantId)this.adviser.select(id,variantId);}
  if(['close','home','browse','picks','shortlist'].includes(action)){this.openProductId=null;this.openVariantId=null;}
  if(action==='scroll'){if(!['next','previous','top','bottom'].includes(direction))return{clarification:'Would you like the next or previous items?'};event.direction=direction;event.target=this.openProductId?'product':'catalogue';}
  if(action==='save'){const key=selectionKey(id,variantId);if(variantId)this.saved.delete(id);this.saved.add(key);if(variantId)this.savedOptions.set(key,variantId);}
  if(action==='unsave'&&!this.saved.has(selectionKey(id,variantId))&&!this.saved.has(id))return{clarification:'That option was not in your shortlist.'};
  if(action==='unsave'){this.saved.delete(selectionKey(id,variantId));this.saved.delete(id);}
  if(action==='browse'){const category=categoryName(args.category);if(!category)return{clarification:'Which catalogue category would you like to browse?'};this.screen='browse';this.category=category;this.visibleIds=null;event.category=category;}
  if(action==='shortlist'){this.screen='shortlist';this.visibleIds=null;}
  if(action==='picks'){if(!this.picks.length)this.picks=[...this.adviser.visible];this.adviser.visible=[...this.picks];this.screen='picks';this.visibleIds=null;}
  if(action==='home'){this.visibleIds=null;this.screen='home';}
  if(action==='phone'){event.items=this.saved.size?[...this.saved]:displayed.filter(p=>p.variantId||p.selectedVariantId).slice(0,20).map(p=>selectionKey(p.id,p.variantId||p.selectedVariantId));if(!event.items.length)return{clarification:'There are no lights to share yet. Which type would you like to see?'};}
  if(['photo','phone','staff'].includes(action)){this.openProductId=null;this.openVariantId=null;}
  if(action==='photo'){if(mode&&!['room','fitting'].includes(mode))return{error:'Unknown photo mode.'};if(mode)event.mode=mode;}
  if(action==='reset'){this.visibleIds=null;this.actual=null;this.openProductId=null;this.openVariantId=null;this.saved.clear();this.savedOptions.clear();this.adviser.visible=[];this.adviser.constraints={};this.adviser.seen?.clear();this.adviser.selected?.clear();this.picks=[];this.screen='home';this.lastDiscussed=null;}
  const events=[];if(['photo','phone','staff','home','browse','picks','shortlist'].includes(action))events.push({type:'ui',action:'close'});
  // Re-publish the cached result set so "back/refresh my picks" cannot merely promise it.
  if(action==='picks'&&this.picks.length)events.push({type:'products',products:this.picks});events.push(event);
  this.actual=null;
  return{confirmedBrief:this.adviser.constraints,events,saved:[...this.saved],savedOptions:Object.fromEntries(this.savedOptions),screen:this.screen,displayed:this.displayed().map((p,i)=>({id:p.id,name:p.name,variantId:p.variantId||p.selectedVariantId,position:i+1})),notificationSent:false,orderPlaced:false};
 }
}
