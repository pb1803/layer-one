'use strict';
/**
 * Offline Windows icon generator (no third-party dependencies).
 * Creates an original blue Layer One L1 glyph in PNG and ICO format.
 */
const fs=require('node:fs');
const path=require('node:path');
const zlib=require('node:zlib');
const SIZE=256;
const roundRect=(x,y,left,top,width,height,radius)=>{
 const dx=Math.max(left+radius-x,0,x-(left+width-radius));
 const dy=Math.max(top+radius-y,0,y-(top+height-radius));
 return Math.hypot(dx,dy)<=radius;
};
const segmentDistance=(x,y,ax,ay,bx,by)=>{
 const vx=bx-ax,vy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy)));
 return Math.hypot(x-ax-t*vx,y-ay-t*vy);
};
const data=Buffer.alloc(SIZE*SIZE*4);
for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
 const i=(y*SIZE+x)*4;
 let coverage=0,white=0,blueOne=0;
 for(const ox of [.25,.75])for(const oy of [.25,.75]){
  const px=x+ox,py=y+oy;
  if(roundRect(px,py,3,3,250,250,55))coverage++;
  if(segmentDistance(px,py,68,58,68,177)<=10 || segmentDistance(px,py,68,177,150,177)<=10)white++;
  if(segmentDistance(px,py,145,126,183,102)<=9 || segmentDistance(px,py,183,102,183,182)<=9)blueOne++;
 }
 const a=Math.min(255,coverage*255/4),t=(x+y)/(2*SIZE);
 const base=[Math.round(27+67*t),Math.round(82+66*t),Math.round(182+58*t)];
 const w=white/4,b=blueOne/4;
 data[i]=Math.round(base[0]*(1-w)*(1-b)+255*w*(1-b)+207*b);
 data[i+1]=Math.round(base[1]*(1-w)*(1-b)+255*w*(1-b)+228*b);
 data[i+2]=Math.round(base[2]*(1-w)*(1-b)+255*w*(1-b)+255*b);
 data[i+3]=a;
}
function chunk(type,payload){
 const name=Buffer.from(type);
 const size=Buffer.alloc(4);size.writeUInt32BE(payload.length);
 const pre=Buffer.concat([name,payload]);
 let crc=0xffffffff;
 for(const byte of pre){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^(crc&1?0xedb88320:0);}
 const tail=Buffer.alloc(4);tail.writeUInt32BE((crc^0xffffffff)>>>0);
 return Buffer.concat([size,pre,tail]);
}
const rows=Buffer.alloc((SIZE*4+1)*SIZE);
for(let y=0;y<SIZE;y++){
 const offset=y*(SIZE*4+1);
 rows[offset]=0;
 data.copy(rows,offset+1,y*SIZE*4,(y+1)*SIZE*4);
}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(SIZE,0);ihdr.writeUInt32BE(SIZE,4);ihdr[8]=8;ihdr[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);
const icoHeader=Buffer.alloc(22);icoHeader.writeUInt16LE(1,2);icoHeader.writeUInt16LE(1,4);
icoHeader[6]=0;icoHeader[7]=0;icoHeader.writeUInt16LE(1,10);icoHeader.writeUInt16LE(32,12);
icoHeader.writeUInt32LE(png.length,14);icoHeader.writeUInt32LE(22,18);
const dir=path.resolve(__dirname,'../build');fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'icon.png'),png);
fs.writeFileSync(path.join(dir,'icon.ico'),Buffer.concat([icoHeader,png]));
console.log('Generated original Layer One Windows application icon');
