export const BOARD_GAME_NAMES = {chess:'Cờ vua',xiangqi:'Cờ tướng',gomoku:'Cờ caro',go:'Cờ vây'};
export const BOARD_GAME_LEVELS = ['Dễ','Trung bình','Khó','Kiện tướng'];
export const BOARD_TABLES = [-42,-33,-24].flatMap(x=>[54,62].map(z=>({x,z}))).map((point,index)=>{
  const {x,z}=point;
  const seats=[[-1.78,0],[1.78,0],[0,-1.78],[0,1.78]].map(([dx,dz],i)=>({
    x:x+dx,z:z+dz,rotation:Math.atan2(-dx,-dz),index:i
  }));
  return {...point,id:index+1,seats};
});
export function nearbyBoardTable(point, distance=3.4) {
  if(!point)return null;
  return BOARD_TABLES.find(t=>Math.hypot(point.x-t.x,point.z-t.z)<=distance)??null;
}
