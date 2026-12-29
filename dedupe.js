// drops long stretches that repeat text already written (spelling may differ a little)
function dedupe(text,earlier){
  const norm=w=>w.replace(/[.,،؛:!?؟()"«»\u200c]/g,'').replace(/[أآ]/g,'ا').toLowerCase();
  const grams=(w,i)=>w.slice(i,i+4).join(' ');
  const seen=new Set(),e=earlier.split(/\s+/).map(norm).filter(Boolean).slice(-900);
  for(let i=0;i+4<=e.length;i++)seen.add(grams(e,i));
  const raw=text.split(/\s+/).filter(Boolean),w=raw.map(norm),hit=new Array(raw.length).fill(false);
  for(let i=0;i+4<=w.length;i++){
    if(seen.has(grams(w,i)))hit.fill(true,i,i+4);
    if(i>=4)seen.add(grams(w,i-4)); // earlier words of this same text count too
  }
  const drop=new Array(raw.length).fill(false);
  for(let i=0;i<raw.length;){
    if(!hit[i]){i++;continue}
    let j=i,last=i,n=0;
    while(j<raw.length&&j-last<=4){if(hit[j]){last=j;n++}j++}
    const span=last-i+1;
    if(span>=14&&n/span>=0.7)drop.fill(true,i,last+1);
    i=last+1;
  }
  return raw.filter((_,i)=>!drop[i]).join(' ');
}
// a ....guess.... that only repeats its neighbour adds nothing
const tidy=t=>t.replace(/(\S+) \.{4}\1\.{4}(?=\s|$)/g,'$1').replace(/\.{4}([^.\s]+)\.{4} \1(?=\s|$)/g,'$1');
