import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const directory = fileURLToPath(new URL('./assets/', import.meta.url));
mkdirSync(directory, { recursive: true });
const save = (name, body, w, h) => writeFileSync(`${directory}${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const fixed = n => n.toFixed(2);
let torus = '<defs><radialGradient id="bg"><stop stop-color="#33465b"/><stop offset="1" stop-color="#18263a"/></radialGradient><radialGradient id="shadow"><stop stop-color="#071423" stop-opacity=".7"/><stop offset="1" stop-color="#071423" stop-opacity="0"/></radialGradient></defs><rect width="700" height="760" fill="url(#bg)"/><ellipse cx="350" cy="590" rx="240" ry="65" fill="url(#shadow)"/>';
function tp(u,v){let x=(170+68*Math.cos(v))*Math.cos(u),y=(170+68*Math.cos(v))*Math.sin(u),z=68*Math.sin(v);const a=.9,b=.38;const yy=y*Math.cos(a)-z*Math.sin(a),zz=y*Math.sin(a)+z*Math.cos(a);return [350+x*Math.cos(b)-yy*Math.sin(b),355+x*Math.sin(b)+yy*Math.cos(b),zz];}
const lines=[];
for(let u=0;u<Math.PI*2;u+=Math.PI/44){const pts=[];let z=0;for(let j=0;j<=96;j++){const p=tp(u,j/96*Math.PI*2);pts.push(p);z+=p[2];}lines.push({pts,z:z/pts.length});}
for(let v=0;v<Math.PI*2;v+=Math.PI/22){const pts=[];let z=0;for(let j=0;j<=160;j++){const p=tp(j/160*Math.PI*2,v);pts.push(p);z+=p[2];}lines.push({pts,z:z/pts.length});}
lines.sort((a,b)=>a.z-b.z).forEach(({pts,z})=>torus+=`<path d="${pts.map((p,i)=>`${i?'L':'M'}${fixed(p[0])},${fixed(p[1])}`).join(' ')}" fill="none" stroke="#e1e3d3" stroke-opacity="${fixed(.36+(z+200)/400*.5)}" stroke-width=".8"/>`);
torus+='<g stroke="#d5ded2" stroke-opacity=".5" stroke-width=".7"><path d="M70 630h65m-32-32v64M565 115h65m-32-32v64"/></g>';
save('torus',torus,700,760);
let landscape='<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#243349"/><stop offset="1" stop-color="#101e31"/></linearGradient></defs><rect width="1500" height="400" fill="url(#bg)"/>';
for(let row=0;row<85;row++){const points=[];for(let x=0;x<=1500;x+=7){const y=55+row*4+Math.sin(x*.006+row*.027)*35+Math.cos(x*.012-row*.018)*22+Math.sin(x*.025+row*.045)*8;points.push(`${x},${fixed(y)}`);}landscape+=`<polyline points="${points.join(' ')}" fill="none" stroke="#d0d5c7" stroke-opacity="${fixed(.25+row/200)}" stroke-width=".65"/>`;}
save('landscape',landscape,1500,400);
function elevation(x,z){return 240*Math.exp(-((x-11)**2/23+(z-17)**2/48))+180*Math.exp(-((x-23)**2/35+(z-11)**2/25))+120*Math.exp(-((x-5)**2/28+(z-5)**2/25))+(Math.sin(x*1.7+z*.8)*Math.cos(z*1.3)+Math.sin(z*2.7+x*.9))*(12+10*Math.sin(x*.3));}
function terrainPoint(x,z){const e=elevation(x,z);return [350+(x-z)*17,175+(x+z)*10-e,e];}
let terrain='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#d7d9cf"/><stop offset="1" stop-color="#8d9da2"/></linearGradient></defs><rect width="700" height="800" fill="url(#sky)"/><circle cx="520" cy="125" r="53" fill="#e9e9dc" opacity=".8"/>';
for(let sum=0;sum<62;sum++)for(let x=0;x<31;x++){const z=sum-x;if(z<0||z>=31)continue;const a=terrainPoint(x,z),b=terrainPoint(x+1,z),c=terrainPoint(x,z+1),d=terrainPoint(x+1,z+1);for(const pts of [[a,b,c],[b,d,c]]){const shade=Math.max(42,Math.min(190,100+(pts[0][2]-pts[1][2])*1.9+(pts[0][2]-pts[2][2])*.7));terrain+=`<polygon points="${pts.map(p=>`${fixed(p[0])},${fixed(p[1])}`).join(' ')}" fill="rgb(${shade},${shade+9},${shade+12})" stroke="#2c4050" stroke-opacity=".5" stroke-width=".45"/>`;}}
terrain+='<g stroke="#243449" stroke-width=".7" opacity=".6"><path d="M45 75h25m-12-12v25M620 680h25m-12-12v25"/></g>';
save('terrain',terrain,700,800);
console.log('Generated 3 local SVG illustrations.');
