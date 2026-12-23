import {readFileSync} from 'node:fs';

const module=new WebAssembly.Module(readFileSync(new URL('./board-rules-native/dist/adjudicator.wasm',import.meta.url)));
const solver=new WebAssembly.Instance(module).exports;

// A null result means the solver could not establish either conclusion.
export function chessMatePossible(fen,side,full=false){
  const bytes=Buffer.from(fen,'utf8');
  if(bytes.length>256||![0,1].includes(side))return null;
  try{
    new Uint8Array(solver.memory.buffer,solver.input_ptr(),bytes.length).set(bytes);
    const result=solver.adjudicate(bytes.length,side,Number(full));
    return result===1?false:result===0&&full?true:null;
  }catch{return null;}
}
