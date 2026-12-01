import {preferenceFactsFromSpeech,constraintsFromUserTurn} from './brief-constraints.mjs';
import {asksForFit,asksToAdjustFit} from './fit-intent.mjs';
import {navigationIntent} from './navigation-intent.mjs';
// Resolve explicit application commands locally; semantic/ambiguous language still
// goes to the provider. Both typed entry paths use this same classifier.
export function localRequest(text,context={}) {
 const t=String(text||'').trim();if(/compare|side by side/i.test(t))return null;const facts={...preferenceFactsFromSpeech(t,context.constraints||{}),...constraintsFromUserTurn(t,context.constraints||{})};let command;
 if(/^(?:please )?(?:start again|reset|restart)\b/i.test(t))command={action:'reset'};
 else if(/\bback to (?:my |the |your )?(?:lights|picks|options|recommendations)\b/i.test(t))command={action:'picks'};
 else if(context.pendingFit&&/\d/.test(t))command={action:'fit'};
 else if(facts.tableHeightCm&&!/show|find|recommend|change|lights/i.test(t))command={action:'recordMeasurement'};
 else if(navigationIntent(t)==='home')command={action:'home'};
 else if(/^(?:please )?(?:close|dismiss)\b/i.test(t))command={action:'close'};
 else if(/\b(?:show|open|see) (?:me )?(?:my |the )?shortlist\b/i.test(t))command={action:'shortlist'};
 else if(/\b(?:send|show).{0,25}\bphone\b/i.test(t))command={action:'phone'};
 else if(/\b(?:get|ask|call|speak to|member of).{0,25}\bstaff\b/i.test(t))command={action:'staff'};
 else if(/\b(?:share|upload|send|show).{0,25}\b(?:photo|picture)\b/i.test(t))command={action:'photo',mode:/room/i.test(t)?'room':'fitting'};
 else if(/^(?:please )?(?:save|unsave|remove)\b/i.test(t))command={action:/unsave|remove/i.test(t)?'unsave':'save'};
 else if(asksToAdjustFit(t)&&context.fit)command={action:'adjustFit'};
 else if(asksForFit(t))command={action:'fit'};
 else if(/\b(?:cheapest|lowest.price)\b/i.test(t))command={action:'recommend',query:'cheapest light'};
 else if(/\bcheaper\b/i.test(t))command={action:'cheaper'};
 else if(/\b(?:show|browse|explore) (?:me )?(?:all )?(?:pendants|chandeliers|wall lights|ceiling lights|table lamps|floor lamps)\b/i.test(t))command={action:'browse',category:t.match(/pendants|chandeliers|wall lights|ceiling lights|table lamps|floor lamps/i)[0]};
 else if(/\b(?:show|tell me about|open|see).{0,18}\b(?:first|second|third|that|this)\b/i.test(t)&&!facts.finish)command={action:'product'};
 else if(facts.finish&&/\b(?:first|second|third|that|this|one)\b/i.test(t)&&!/actually make/i.test(t))command={action:'finish',finish:facts.finish};
 else if(/\b(?:lights?|lighting|pendants?|chandeliers?|ambient|decorative|reading|task|working|kitchen island|dining table)\b/i.test(t)||Object.keys(facts).length)command={action:'recommend'};
 else if(context.pendingFit&&/\d/.test(t))command={action:'answer'};
 if(!command)return null;return{text:t,facts,command};
}
