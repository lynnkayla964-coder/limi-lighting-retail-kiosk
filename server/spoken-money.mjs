import words from 'words-to-numbers';
const convert=words.wordsToNumbers||words.default||words;
function amount(raw){const value=String(convert(raw.trim().replaceAll(',','').replace(/^£\s*/,''))).trim().match(/^(\d+(?:\.\d+)?)\s*(grand|pounds?|quid|GBP|lb)?$/i);return value?Number(value[1])*(/^grand$/i.test(value[2])?1000:1):null;}
export function spokenMoney(text=''){
 if(/[$€]|\b(?:dollars?|euros?)\b/i.test(text)&&!/[£]|\b(?:pounds?|quid|sterling|grand|GBP|lb)\b/i.test(text))return {};
 // Split ranges before number conversion: converting an entire 'one hundred
 // and two hundred' phrase would add the two separate bounds together.
 const range=text.match(/\bbetween\s+(.+)\s+and\s+(.+?)\s*(?:pounds?|quid|GBP|sterling)\b/i);
 if(range){const min=amount(range[1]),max=amount(range[2]);if(min>0&&max>=min)return{minPrice:min,budget:max};}
 const normalized=String(convert(text)).replace(/\b(\d+(?:\.\d+)?)\s+grand\b/gi,(_,n)=>Number(n)*1000+' pounds').replace(/\bquid\b/gi,'pounds');
 const cap=normalized.match(/\b(?:under|below|less than|up to|no more than|not over|nothing over|budget|can spend|stretch to|spend up to|maximum|limit(?: of| is)?)\b.{0,30}?(?:£\s*([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*(?:pounds?|GBP|lb)\b)/i);
 return cap?{budget:Number((cap[1]||cap[2]).replaceAll(',',''))}:{};
}
