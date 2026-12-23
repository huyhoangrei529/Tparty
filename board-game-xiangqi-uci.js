const symbols={r:'r',h:'n',e:'b',a:'a',k:'k',c:'c',s:'p'};
const coordinate=i=>'abcdefghi'[i%9]+(9-Math.floor(i/9));
const index=s=>'abcdefghi'.indexOf(s[0])+(9-Number(s[1]))*9;

export function xiangqiUciPosition(state){
  const start=state.startFen?.replace(/[heHE]/g,c=>({h:'n',e:'b',H:'N',E:'B'})[c])??'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1';
  if(state.trail.length)return 'position fen '+start+' moves '+state.trail.map(m=>coordinate(m.from)+coordinate(m.to)).join(' ');
  const rows=[];
  for(let y=0;y<10;y++){
    let row='',empty=0;
    for(let x=0;x<9;x++){
      const piece=state.board[y*9+x];
      if(!piece){empty++;continue;}
      if(empty){row+=empty;empty=0;}
      const char=symbols[piece[1]];row+=piece[0]==='0'?char.toUpperCase():char;
    }
    if(empty)row+=empty;rows.push(row);
  }
  return 'position fen '+rows.join('/')+' '+(state.turn===0?'w':'b')+' - - 0 1';
}

export function parseXiangqiUciMove(raw){
  return /^[a-i][0-9][a-i][0-9]$/.test(raw)?{from:index(raw.slice(0,2)),to:index(raw.slice(2,4))}:null;
}
