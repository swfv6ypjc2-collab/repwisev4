const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const root=path.resolve(__dirname,'..');
const crc=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
function chunk(t,b){let n=Buffer.from(t),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(b.length);c.writeUInt32BE(crc(Buffer.concat([n,b])));return Buffer.concat([l,n,b,c]);}
const curves=[[[.69,.28],[.63,.20],[.37,.20],[.32,.34]],[[.32,.34],[.24,.53],[.70,.48],[.69,.64]],[[.69,.64],[.68,.80],[.39,.82],[.29,.70]]];
const pts=[];for(const [a,b,c,d] of curves)for(let i=0;i<=32;i++){let t=i/32,u=1-t;pts.push([u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]]);}
function make(n,beta){const raw=Buffer.alloc((n*4+1)*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 let X=(x+.5)/n,Y=(y+.5)/n,dist=1;for(let i=1;i<pts.length;i++){let [a,b]=pts[i-1],[c,d]=pts[i],dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((X-a)*dx+(Y-b)*dy)/(dx*dx+dy*dy||1)));dist=Math.min(dist,Math.hypot(X-a-t*dx,Y-b-t*dy));}
 let col=[9,9,13];if(dist<.047)col=[255,255,255];if(X>.34&&X<.66&&Y>.84&&Y<.865)col=[139,92,246];
 if(beta&&X>.71&&X<.92&&Y>.72&&Y<.91){col=[139,92,246];let u=(X-.71)/.21,v=(Y-.72)/.19;const glyph=['11110','10001','11110','10001','11110'];let gx=Math.floor((u-.25)*8),gy=Math.floor((v-.16)*7);if(gy>=0&&gy<5&&gx>=0&&gx<5&&glyph[gy][gx]==='1')col=[255,255,255];}
 let o=y*(n*4+1)+1+x*4;raw[o]=col[0];raw[o+1]=col[1];raw[o+2]=col[2];raw[o+3]=255;
 }let h=Buffer.alloc(13);h.writeUInt32BE(n,0);h.writeUInt32BE(n,4);h[8]=8;h[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',z.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
for(const ch of ['beta','production'])for(const n of [180,192,512])fs.writeFileSync(path.join(root,'branding',ch,'icon-'+n+'.png'),make(n,ch==='beta'));
