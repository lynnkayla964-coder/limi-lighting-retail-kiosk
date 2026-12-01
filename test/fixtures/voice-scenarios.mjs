// Verbatim customer scenarios from work/claude-voice-test-plan.md. No grading here.
const turns=(...text)=>text.map(text=>({text}));
export const voiceScenarios=[
 {id:'V1',turns:turns("I'm looking for a light for my living room.","Can you let me finish first… I'm looking for a chandelier, brass or gold, flush to the ceiling.","I like the Velisse hanging chandelier, can you show me that?","Yes, my ceiling height is 2.4 metres. Can you show me the large size?","Yeah that's okay. Can you show me anything else that's similar to this?","Go back to those brass ones you showed me before.","Anyway, show me something for my hallway, it's a high ceiling, maybe five metres.","I don't think these are for a hallway that size. Show me something very, very large.","Something more like a pendant style.","How are these for a stairwell?","Can you show me a 24-pendant light?","That's all, thanks.")},
 {id:'V2',turns:turns("Hiya… um… we've just redone the kitchen and I need something over the island.","It's about two metres long.","Three pendants in a row I think. Chrome if you've got it.","What's the drop on the second one?","And how much for three of them?","Lovely, save that.")},
 {id:'V3',turns:turns("I need a bathroom light.","It's going right above the shower.","Is that one actually safe there?","What does IP44 mean?")},
 {id:'V4',turns:turns("My ceilings are really low, like… two point two.","Bedroom.","Not crystal, I hate crystal.","Something warmer.","What's the smallest one?")},
 {id:'V5',turns:turns("Show me the Amariella.","What sizes does it come in?","And colours?","How wide is the medium?","Would the large fit a two point six ceiling over a dining table?")},
 {id:'V6',turns:turns("I want a chandelier for my dining room, table seats eight.","Traditional.","Nothing over fifteen hundred.","Which would you pick?","Why?")},
 {id:'V7',turns:[{text:'Wall lights please'},{text:'No sorry — floor lamps.',bargeAfterFirstAudioMs:1000}]},
 {id:'V8',turns:turns("Have you got the Crystallite?","The twenty-four pendant one.","How much is it?","Is there a gold one?")},
 {id:'V9',turns:turns("Do you have anything like the Lucian but cheaper?","Smaller is fine.","Save the first two.","Send them to my phone.")},
 {id:'V10',turns:turns("I don't really know what I want.","It's for the hall.","Normal height.","Something that makes a statement when you walk in.","Number three looks nice, tell me about it.","Can I see it in black?")},
 {id:'V11',turns:turns('Can someone help me?')},
 {id:'V12',turns:turns('Start again please.')},
 {id:'V13',turns:turns('Thanks, bye.')},
 {id:'V14',turns:turns('Do you sell sofas?')},
 {id:'V15',turns:turns("What's your best seller?")},
 {id:'V16',turns:turns(...['Amariella','Velisse','Lucian','Veladoré','Crystallite','Seraphina','Juniper','Odessa','Monroe','Zena','Ottavia','Cala','Rylee','Neris','Eira','Altair','Blaton','Astoria','Vespera','Orleans'].map(name=>'Can I see the '+name))},
 {id:'V17',turns:turns('two point four metres','two forty','eight foot ceiling','under two fifty','about a grand','sixty centimetres wide')},
 {id:'V18',turns:turns("So basically we moved in last month and the lounge is quite dark and my husband wants something modern but I like a bit of sparkle, not too much though, and the ceiling's normal I think, what would you suggest?")},
 {id:'V19',wakeSilence:true,turns:[{text:'Hey LIMI',silenceAfterMs:20000}]},
 {id:'V20',turns:[{text:'show me pendants',backgroundSpeech:'no not that one'}]},
];
