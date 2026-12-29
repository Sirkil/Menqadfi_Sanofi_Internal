'use strict';
// Two-stage detector: navy tile proposals, then a neural classifier on each
// perspective-normalized crop. No camera frames leave this browser.
const detectShapes=(()=>{
 const [w1,b1,w2,b2]=shapeModel.weights.map(a=>Float32Array.from(a));
 const refs=shapeModel.reference;
 const width=800,height=400,count=width*height;
 const mask=new Uint8Array(count), queue=new Int32Array(count),gray=new Uint8Array(count);
 function dense(input,w,b,activate){
  const out=new Float32Array(b.length);
  let k=0;
  for(let j=0;j<b.length;j++){
   let v=b[j];
   for(let i=0;i<input.length;i++)v+=input[i]*w[k++];
   out[j]=activate?Math.max(0,v):v;
  }
  return out;
 }
 function classify(pixels){
  const logits=dense(dense(pixels,w1,b1,true),w2,b2,false);
  const max=Math.max(...logits),id=logits.indexOf(max);
  let sum=0;
  for(const x of logits)sum+=Math.exp(x-max);
  const confidence=1/sum;
  if(id===12||confidence<.965)return {id:-1,confidence};
  // Reject unfamiliar designs even if the network strongly prefers one class.
  let aa=0,bb=0,ab=0;
  const ref=refs[id];
  for(let i=0;i<pixels.length;i++){
   aa+=pixels[i]*pixels[i];bb+=ref[i]*ref[i];ab+=pixels[i]*ref[i];
  }
  return {id:ab>0.61*Math.sqrt(aa*bb)?id:-1,confidence};
 }
 function crop(c){
  const out=new Float32Array(768);
  const sorted=[];
  for(let y=1;y<23;y++)for(let x=1;x<31;x++){
   let v=0;
   for(let iy=0;iy<3;iy++)for(let ix=0;ix<3;ix++){
    const u=(x+(ix+.5)/3)/32,t=(y+(iy+.5)/3)/24;
    const a=(1-u)*(1-t),b=u*(1-t),d=(1-u)*t,e=u*t;
    const px=Math.round(a*c[0]+b*c[2]+e*c[4]+d*c[6]);
    const py=Math.round(a*c[1]+b*c[3]+e*c[5]+d*c[7]);
    v+=gray[py*width+px];
   }
   sorted.push(out[y*32+x]=v/9);
  }
  sorted.sort((a,b)=>a-b);
  const black=sorted[220],range=sorted[648]-black;
  if(range<38)return {id:-1,confidence:0};
  for(let i=0;i<out.length;i++)out[i]=Math.min(1,Math.max(0,(out[i]-black)/range));
  return classify(out);
 }
 function read({data,width:w,height:h}){
  if(w!==width||h!==height)throw Error('Expected an 800 × 400 board crop.');
  const found=[];
  for(let i=0,j=0;i<count;i++,j+=4){
   const r=data[j],g=data[j+1],b=data[j+2];
   gray[i]=(r+2*g+b)>>2;
   mask[i]=+(r<116&&g<135&&b>r+12&&b>g+7);
  }
  for(let seed=0;seed<count;seed++){
   if(!mask[seed])continue;
   let n=1,minX=w,maxX=0,minY=h,maxY=0,lo=1e5,hi=-1e5,left=1e5,right=-1e5;
   const c=new Float32Array(8);
   queue[0]=seed;mask[seed]=0;
   for(let k=0;k<n;k++){
    const pos=queue[k],x=pos%w,y=(pos/w)|0;
    if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
    if(x+y<lo){lo=x+y;c[0]=x;c[1]=y}
    if(x-y>right){right=x-y;c[2]=x;c[3]=y}
    if(x+y>hi){hi=x+y;c[4]=x;c[5]=y}
    if(x-y<left){left=x-y;c[6]=x;c[7]=y}
    for(let j=0;j<4;j++){
     if((j===0&&!x)||(j===1&&x===w-1))continue;
     const q=pos+(j===0?-1:j===1?1:j===2?-w:w);
     if(mask[q]){mask[q]=0;queue[n++]=q}
    }
   }
   const bw=maxX-minX,bh=maxY-minY;
   if(n<1300||bw<46||bh<34)continue;
   const ratio=Math.hypot(c[2]-c[0],c[3]-c[1])/Math.hypot(c[6]-c[0],c[7]-c[1]);
   const valid=minX>1&&maxX<w-2&&minY>1&&maxY<h-2&&ratio>.84&&ratio<2.1&&n>.30*bw*bh;
   found.push({...(valid?crop(c):{id:-1,confidence:0}),x:(minX+maxX)/2/w,y:(minY+maxY)/2/h,
     box:[minX/w,minY/h,bw/w,bh/h]});
  }
  return found.sort((a,b)=>a.x-b.x);
 }
 return read;
})();
