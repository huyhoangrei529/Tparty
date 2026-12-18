const DEFAULT_WORDS=['địt','đụ má','đmm','đcm','đm','lồn','cặc','buồi','fuck','fucking','shit','bitch','asshole'];
const substitutions={'@':'a','0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','$':'s','!':'i'};
const variants=Object.entries(substitutions);

const fold=value=>value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu,'').replace(/đ/g,'d');
const graphemes=new Intl.Segmenter('vi',{granularity:'grapheme'});
const ambiguous=new Set(['lon','cac','buoi','dm']);
const accent=/[đ\p{M}]/u;

export function createChatFilter(extra=''){
  const patterns=new Map();
  for(const value of [...DEFAULT_WORDS,...extra.split(',').slice(0,100)]){
    const letters=[...value.normalize('NFKC').toLowerCase()].filter(c=>/^[a-z0-9]$/.test(fold(c)));
    if(letters.length<2||letters.length>48)continue;
    const term=letters.map(fold).join(''),literal=letters.join('');
    const groups=letters.map(c=>{
      const base=fold(c);
      return '(['+base+variants.filter(([,replacement])=>replacement===base).map(([symbol])=>symbol).join('')+']+)';
    });
    patterns.set(literal,{letters,term,ambiguous:ambiguous.has(term)&&literal!==term,
      pattern:new RegExp('(?<![\\p{L}\\p{N}\\p{M}])'+groups.join('[\\p{P} \\t]{0,4}')+'(?![\\p{L}\\p{N}\\p{M}])','gud')});
  }
  return function mask(original){
    let normalized='';
    const positions=[];
    const parts=[...graphemes.segment(original)];
    for(const [part,{segment}] of parts.entries()){
      const next=fold(segment),spelling=segment.normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu,'');
      const position={part,spelling,accented:accent.test(spelling.normalize('NFD'))};
      for(let i=0;i<next.length;i++)positions.push(position);
      normalized+=next;
    }
    const mask=new Uint8Array(parts.length);
    for(const {pattern,letters,term,ambiguous:needsAccent} of patterns.values()){
      for(const hit of normalized.matchAll(pattern)){
        const start=positions[hit.index].part,end=positions[hit.index+hit[0].length-1].part;
        let distinctAccent=false,valid=true;
        for(const [i,[from,to]] of hit.indices.slice(1).entries()){
          for(let j=from;j<to;j++){
            const {accented,spelling}=positions[j];
            if(accented){distinctAccent=true;if(spelling!==letters[i])valid=false;}
          }
        }
        if(!valid||needsAccent&&!distinctAccent&&hit[0]===term)continue;
        mask.fill(1,start,end+1);
      }
    }
    return parts.map(({segment},i)=>mask[i]&&!/^\s+$/u.test(segment)&&!/^[\p{Cf}]+$/u.test(segment)?'*':segment).join('');
  };
}
