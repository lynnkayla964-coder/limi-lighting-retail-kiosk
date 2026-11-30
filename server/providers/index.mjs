import{VertexProvider}from'./vertex.mjs';
export function createProvider({kind='vertex',...config}={}){if(kind==='vertex')return new VertexProvider(config);throw Error(`Provider '${kind}' is not installed. Add an adapter implementing generate, interpretAudio and speak.`);}
