// Alternate meanings/wording exercise the semantic boundary; the original
// shopper fixture and its checks are deliberately left unchanged.
(()=>{
const A=window.__A,K=A.K;let n=0;
const add=turns=>A.SC.push({id:'R'+String(++n).padStart(2,'0'),g:'R',turns});
const T=(say,...checks)=>({say,checks});
for(const say of ['Could an employee come and advise us?','I would rather deal with a person, please','Can you find a colleague for me?','Where do I go to pay for this?','May I have some human assistance?','Is there a salesperson available?'])add([T(say,K.ui('staff'))]);
for(const say of ['Could you WhatsApp this selection to me?','Send a copy over to my handset','I would like a link to keep these','Can I take the choices away on my mobile?','How do I get a QR for these?','Let me keep this list for later'])add([T('Pendants please',K.some(2)),T(say,K.ui('phone'))]);
for(const say of ['Wipe the slate clean for me','Forget this search; begin from scratch','Discard everything and restart','A fresh session, please'])add([T('Wall lights please',K.some(2)),T(say,K.ui('reset'))]);
for(const say of ["Cheers, I'm heading off now","That's me finished, thanks for your help","We are leaving now, thanks"])add([T('Table lamps please',K.some(2)),T(say,K.ui('reset'))]);
for(const say of ['A pendant for less than a hundred and fifty quid','I can stretch to 150 pounds for a pendant','Keep the pendants below one hundred fifty pounds'])add([T(say,K.max(150),K.cat(['Pendants']),K.some(1))]);
add([T('I have up to a grand for a chandelier',K.max(1000),K.cat(['Chandeliers']),K.some(1))]);
add([T('A pendant between one hundred and two hundred pounds',K.max(200),K.some(1),({P})=>P.some(p=>p.price<100)?['below lower price bound']:[])]);
for(const say of ['Do you carry chandeliers finished in gold?','Can we look at gold versions of the chandeliers?','A chandelier with a gold finish, please'])add([T(say,K.finish('gold'),K.cat(['Chandeliers']),K.some(1))]);
for(const say of ['Something in antique brass above our dining table','For the lounge, a brass-coloured ceiling fitting'])add([T(say,K.finish('brass'),K.some(1))]);
add([T('Chandeliers for the sitting room',K.some(2)),T('I really dislike gold',K.notfinish('gold')),T('Black would clash as well',K.notfinish('gold'),K.notfinish('black')),T('Other choices please',K.notfinish('gold'),K.notfinish('black'))]);
for(const say of ['A lamp for our sheltered balcony','Lighting beneath a covered veranda','We need a fitting outside in the courtyard'])add([T(say,K.ip())]);
for(const say of ['Can you show only fittings with an IP rating?','A light in a room that gets very steamy','A rated light for the ensuite'])add([T(say,K.ip(),K.some(1))]);
for(const say of ['Under our cottage beams there is barely two metres','Flush ones please, only 2.2 metres up to the ceiling'])add([T(say,K.lowceil(),K.some(1))]);
add([T('Can we see some pendants?',K.some(2)),T('What about the one at the end?',({U,st})=>K.opens(st.list.length-1)({U,st})),T('Add that to my list',K.savedN(1))]);
add([T('Wall fittings for the hallway',K.cat(['Wall lights']),K.some(1)),T('On second thoughts I need a ceiling fitting',K.cat(['Ceiling lights','Pendants','Chandeliers']),K.some(1)),T('Brass would suit it better',K.finish('brass'),K.some(1))]);
})();
