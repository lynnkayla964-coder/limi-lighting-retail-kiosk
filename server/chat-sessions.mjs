import{randomBytes}from'node:crypto';
// Ephemeral, same-origin kiosk state. Cleared on customer reset; never written to disk.
export class ChatSessions{
 constructor(factory,{ttl=15*60*1000,max=12,now=Date.now}={}){Object.assign(this,{factory,ttl,max,now});this.entries=new Map();}
 get(req,res,{fresh=false}={}){const now=this.now();for(const[id,item]of this.entries)if(item.until<=now)this.entries.delete(id);const cookie=String(req.headers.cookie||'').match(/(?:^|;\s*)limi_kiosk_chat=([a-f0-9]{32})(?:;|$)/);let id=cookie?.[1],entry=id&&this.entries.get(id);if(fresh&&entry){this.entries.delete(id);entry=null;}if(!entry){id=randomBytes(16).toString('hex');entry={brain:this.factory(),until:now+this.ttl};this.entries.set(id,entry);while(this.entries.size>this.max)this.entries.delete(this.entries.keys().next().value);res.setHeader('Set-Cookie',`limi_kiosk_chat=${id}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${Math.floor(this.ttl/1000)}`);}entry.until=now+this.ttl;return{id,brain:entry.brain};}
 clear(id,res){this.entries.delete(id);res.setHeader('Set-Cookie','limi_kiosk_chat=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0');}
}
