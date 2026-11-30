import{cp,stat}from'node:fs/promises';
export async function copyChanged(source,destination){await cp(source,destination,{recursive:true,filter:async(from,to)=>{const a=await stat(from);if(a.isDirectory())return true;try{const b=await stat(to);return a.size!==b.size||a.mtimeMs>b.mtimeMs;}catch{return true;}}});}
