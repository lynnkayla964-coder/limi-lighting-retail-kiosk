import{contextualFacts}from'./discovery-questions.mjs';
import{screenPositions}from'./screen-reference.mjs';
import {preferenceFactsFromSpeech,constraintsFromUserTurn,measurementAnswer} from './brief-constraints.mjs';
import {asksForFit,asksToAdjustFit} from './fit-intent.mjs';
import {navigationIntent} from './navigation-intent.mjs';
// Resolve explicit application commands locally; semantic/ambiguous language still
// goes to the provider. Both typed entry paths use this same classifier.
export function quantityForCost(text=''){if(!/how much|total|cost|price/i.test(text))return null;const m=text.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,3})\b/i);if(!m)return null;const n=Number(m[1])||({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12}[m[1].toLowerCase()]);return n>0&&n<=100?n:null;}
export function localRequest(text,context={}) {
 const t=String(text||'').trim();if(/compare|side by side/i.test(t)){const positions=screenPositions(t);if(new Set(positions).size>=2)return{text:t,facts:{},command:{action:'compareProducts',positions:[...new Set(positions)]}};return null;}const facts={...preferenceFactsFromSpeech(t,context.constraints||{}),...constraintsFromUserTurn(t,context.constraints||{}),...contextualFacts(t,context.pendingQuestion,{roomLook:!context.constraints?.colourScheme&&context.askedQuestions?.includes('roomLook'),ceiling:!context.constraints?.ceilingHeightCm&&context.askedQuestions?.includes('ceiling')})};if(facts.fixtureFinishRequest&&!context.selectedProductId&&!/\b(?:first|second|third|selected|this one|that one)\b/i.test(t))facts.globalFinishAnswer=true;let command;
 if(/(?:speak|talk).{0,16}(?:someone|somebody|human|person)|\b(?:staff|human|assistant)\b|anyone who works here|somebody come over|need a person|who can I ask about fitting/i.test(t))command={action:'staff'};
 else if(/(?:share|upload|drop).{0,30}(?:photo|picture|image)|(?:photo|picture|image).{0,30}from.{0,15}(?:phone|mobile)/i.test(t))command={action:'photo',mode:/room/i.test(t)?'room':'fitting'};
 else if(/(?:text|email) me|(?:put|send|show|get).{0,25}(?:phone|mobile)|give me a qr|take this home|look at these later at home/i.test(t))command={action:'phone'};
 else if(/start over|clear everything|new search from scratch|forget all that|begin again/i.test(t))command={action:'reset'};
 else if(/that.s all.{0,15}thank|i am done|i.m done|i am leaving|see you later/i.test(t))command={action:'goodbye'};
 else if(facts.fixtureFinishRequest&&(facts.globalFinishAnswer||!/\b(?:this|that|it|first|second|third|selected)\b/i.test(t)))command={action:'recommend'};
 else if(facts.fixtureFinishRequest&&facts.finish)command={action:'finish',finish:facts.finish};
 else if((facts.environment==='outdoor'||facts.room==='bathroom')&&!/\b(?:is|are|would|can)\b.{0,15}\b(?:it|this|that|they|these)\b.{0,25}(?:safe|waterproof|work)/i.test(t))command={action:'recommend'};
 else if(/\bnarrow(?: it| them| this| these| those| the choices| the options| the list)? down\b|\bnarrow down\b/i.test(t))command={action:'narrow'};
 else if(context.pendingQuestion&&/no preference|don.t mind|not sure|don.t know/i.test(t)){facts.declinedPreference=true;command={action:'recommend'};}
 else if(/\b(?:bye|goodbye|see you)\b/i.test(t))command={action:'goodbye'};
 else if(/(?:what time|when).*(?:close|open)|are you open|opening hours|closing time/i.test(t))command={action:'storeHours'};
 else if(/\b(?:get|ask|find|call).{0,20}(?:someone|somebody|a person|staff).{0,20}(?:help|assist)?/i.test(t))command={action:'staff'};
 else if(/\b(?:sofas?|furniture|chairs?)\b/i.test(t)&&!facts.colourScheme)command={action:'facts'};
 else if(/how much is|how much are|(?:what|which).{0,12}(?:colou?rs|sizes|options)|what are the dimensions|the dimensions|how long.{0,20}drop|longest.{0,20}hang|cheapest of these/i.test(t))command={action:'facts'};
 else if(/(?:minimum|maximum|min|max).{0,20}(?:drop|height|length)|how (?:wide|long|big)|(?:other|different).{0,10}(?:colou?rs|finishes)|why (?:that|this|it)|safe.{0,25}(?:shower|bath)|tell me about it/i.test(t))command={action:'facts',...(screenPositions(t).length?{position:screenPositions(t)[0]}:{})};
 else if(/\b(?:waterproof|weatherproof|dimmable|in stock|IP rating)\b|can i (?:get|have|buy) (?:it|them|this|that) today/i.test(t))command={action:'facts'};
 else if(/\btoo long|anything shorter/i.test(t))command={action:'shorter'};
 else if(quantityForCost(t))command={action:'cost',quantity:quantityForCost(t)};
 else if(/\b(?:previous|earlier|last) (?:ones|lights|options|set|picks)\b/i.test(t))command={action:'previous'};
 else if(/\bjust (?:browsing|looking)\b/i.test(t))command={action:'browse',category:'All lighting'};
 else if(/^(?:please )?(?:start again|reset|restart)\b/i.test(t))command={action:'reset'};
 else if(/\bback to (?:my |the |your )?(?:lights|picks|options|recommendations)\b/i.test(t))command={action:'picks'};
 else if((context.pendingFit||context.fit?.tableHeightType==='reference')&&(Object.keys(measurementAnswer(t,context.pendingFit?.needsMeasurement||'tableHeightCm')).length||facts.tableHeightCm||facts.ceilingHeightCm))command={action:'fit'};
 else if(facts.tableHeightCm&&!/show|find|recommend|change|lights/i.test(t))command={action:'recordMeasurement'};
 else if(navigationIntent(t)==='home')command={action:'home'};
 else if(/^(?:please )?(?:close|dismiss)\b/i.test(t))command={action:'close'};
 else if(/^(?:(?:can|could|would) you |please )?(?:(?:show|open|see|go (?:back )?to|view) (?:me )?)?(?:my |the )?shortlist(?: for me)?(?:,? please)?[.!?\s]*$/i.test(t))command={action:'shortlist'};
 else if(/\b(?:send|show).{0,25}\bphone\b/i.test(t))command={action:'phone'};
 else if(/\b(?:get|ask|call|speak to|member of).{0,25}\bstaff\b/i.test(t))command={action:'staff'};
 else if(/\b(?:share|upload|send|show).{0,25}\b(?:photo|picture)\b/i.test(t))command={action:'photo',mode:/room/i.test(t)?'room':'fitting'};
 else if(/^(?:(?:can|could|would) you |please )?(?:save|unsave|remove)\b|\b(?:add|put)\b.+\b(?:to|on|in) (?:my |the )?shortlist\b/i.test(t)){const positions=screenPositions(t);command={action:/unsave|remove/i.test(t)?'unsave':'save',...(positions.length>1?{positions:[...new Set(positions)]}:{})};}
 else if(asksToAdjustFit(t)&&context.fit)command={action:'adjustFit'};
 else if(/bang my head|hit my head|headroom/i.test(t))command={action:'fit'};
 else if(asksForFit(t))command={action:'fit'};
 else if(/\b(?:best|top)\s*(?:three|3)\b|\bwhich\b.{0,35}\brecommend\b/i.test(t))command={action:'recommend'};
 else if(/\b(?:cheapest|lowest.price)\b/i.test(t))command={action:'recommend',query:'cheapest light'};
 else if(/\bcheaper\b/i.test(t))command={action:'cheaper'};
 else if(/\b(?:show|browse|explore|back to|go back to|now) (?:me )?(?:the )?(?:all )?(?:pendants|chandeliers|wall lights|ceiling lights|table lamps|floor lamps)\b/i.test(t))command={action:'browse',category:t.match(/pendants|chandeliers|wall lights|ceiling lights|table lamps|floor lamps/i)[0]};
 else if(/\b(?:the |that )?last one\b/i.test(t))command={action:'product',position:context.displayed?.length||context.picks?.length||context.products?.length||context.cards?.length};
 else if(/\b(?:that|the) middle one\b/i.test(t))command={action:'product',...(context.displayed?.length===3?{position:2}:{})};
 else if(screenPositions(t).length&&(/show|open|tell|see|number|option|card|item|one/i.test(t)||/^\d{1,2}[.!?]*$/.test(t)))command={action:'product',position:screenPositions(t)[0]};
 else if(/^(?:the )?(?:first|second|third)(?: one| light)?[.!?\s]*$/i.test(t))command={action:'product',position:{first:1,second:2,third:3}[t.match(/first|second|third/i)[0].toLowerCase()]};
 else if(/\b(?:show|tell me about|open|see).{0,18}\b(?:first|second|third|that|this)\b/i.test(t)&&!facts.finish)command={action:'product'};
 else if(facts.finish&&!facts.globalFinishAnswer&&/\b(?:first|second|third|that|this|one)\b/i.test(t)&&!/actually make/i.test(t))command={action:'finish',finish:facts.finish};
 else if(/\b(?:lights?|lighting|pendants?|chandeliers?|ambient|decorative|reading|task|working|kitchen island|dining table)\b/i.test(t)||Object.keys(facts).some(k=>(!['excludedFinishes','excludedShapes','excludedStyles','requestMore'].includes(k)&&facts[k]!=null)||JSON.stringify(facts[k])!==JSON.stringify(context.constraints?.[k])))command={action:'recommend'};
 else if(context.pendingFit&&/\d/.test(t))command={action:'answer'};
 if(!command)return null;return{text:t,facts,command};
}
