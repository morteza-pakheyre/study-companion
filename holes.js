// Silero VAD (legacy model): speech intervals, in seconds, of a 16 kHz mono signal
async function speechSpans(ort,session,pcm){
  const F=1536,zero=()=>new ort.Tensor('float32',new Float32Array(128),[2,1,64]);
  let h=zero(),c=zero(),start=null;const spans=[],sr=new ort.Tensor('int64',BigInt64Array.from([16000n]),[]);
  const close=t=>{if(start!==null&&t-start>=0.3)spans.push([start,t]);start=null};
  for(let i=0;i+F<=pcm.length;i+=F){
    const x=Float32Array.from(pcm.subarray(i,i+F),v=>v/32768);
    const r=await session.run({input:new ort.Tensor('float32',x,[1,F]),h,c,sr});
    h=r.hn;c=r.cn;const p=r.output.data[0],t=i/16000;
    if(p>0.5){if(start===null)start=t}else if(p<0.35)close(t);
  }
  close(pcm.length/16000);return spans;
}
// stretches of speech that no timestamped word covers
function findHoles(spans,words,skip){
  const out=[];
  for(const [s,e] of spans){
    let at=Math.max(s,skip);
    for(const w of words){
      const a=w.start-0.2,b=w.end+0.2;
      if(b<=at||a>=e)continue;
      if(a-at>=0.45)out.push([at,a]);
      at=Math.max(at,b);
    }
    if(e-at>=0.45)out.push([at,e]);
  }
  return out;
}
// put ..... into the live draft at the place where each hole falls between the timed words
function markHoles(draft,words,holes){
  const d=draft.trim().split(/\s+/).filter(Boolean),x=d.map(bare),y=words.map(w=>bare(w.word));
  const L=Array.from({length:x.length+1},()=>new Array(y.length+1).fill(0));
  for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)L[i][j]=x[i]&&x[i]===y[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const at=new Map();
  for(let i=0,j=0;i<x.length&&j<y.length;){
    if(x[i]&&x[i]===y[j])at.set(j++,i++);else if(L[i+1][j]>=L[i][j+1])i++;else j++;
  }
  const marks=new Set();
  for(const [s,e] of holes){
    const k=words.filter(w=>(w.start+w.end)/2<(s+e)/2).length; // number of words before the hole
    let a=k-1;while(a>=0&&!at.has(a))a--;
    let b=k;while(b<y.length&&!at.has(b))b++;
    const from=a>=0?at.get(a):-1,to=b<y.length?at.get(b):x.length;
    // the live text already has extra words here, so nothing is missing
    if(to-from-1>b-a-1)continue;
    marks.add(Math.min(to,from+1+(k-a-1)));
  }
  const out=[];
  for(let i=0;i<=d.length;i++){if(marks.has(i))out.push('.....');if(i<d.length)out.push(d[i])}
  return out.join(' ');
}
