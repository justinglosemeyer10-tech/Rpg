/* Exact terrain projection and pixel artwork extracted from RPG Tracker 3.20.94.
   No save data, character progression, kingdom simulation or encounters.
   Browser API: const map = FantasyWorldMap.create();
*/
(()=>{'use strict';function create(){
const MW=100,MH=100,MAP_CITIES={
'50,37':{name:'Hauptstadt',kind:'Hauptstadt'},'50,6':{name:'Eisdorf',kind:'Eis'},'86,10':{name:'Feuerdorf',kind:'Feuer'},'92,37':{name:'Donnerdorf',kind:'Donner'},'84,66':{name:'Erddorf',kind:'Erde'},'49,69':{name:'Winddorf',kind:'Wind'},'10,64':{name:'Wasserdorf',kind:'Wasser'},'9,37':{name:'Schattendorf',kind:'Schatten'},'13,10':{name:'Lichtdorf',kind:'Licht'}};
function lineRoad(set,a,b){let [x,y]=a,[tx,ty]=b,guard=0;while((x!==tx||y!==ty)&&guard++<600){set.add(x+','+y);if(x!==tx&&((x+y+guard)%5!==0||y===ty))x+=Math.sign(tx-x);else if(y!==ty)y+=Math.sign(ty-y)}set.add(tx+','+ty)}
function roadSet(){let s=new Set(),c=[50,37];[[50,6],[86,10],[92,37],[84,66],[49,69],[24,58],[9,37],[13,10]].forEach(t=>lineRoad(s,c,t));lineRoad(s,[24,58],[10,64]);return s}const ROADS=roadSet();
function blob(x,y,cx,cy,rx,ry,wave=0){let nx=(x-cx)/rx,ny=(y-cy)/ry;let edge=nx*nx+ny*ny;let wob=(Math.sin(x*.47+y*.19)+Math.sin(x*.21-y*.41)+Math.sin((x+y)*.13))*.055*wave;return edge+wob<1}
function terrain(x,y){let k=x+','+y;if(MAP_CITIES[k])return'road';
// Südwestküste: große, unregelmäßige Meeresbucht mit Insel um das Wasserdorf.
let coast=54+Math.round(3*Math.sin(x*.31)+2*Math.sin(x*.13));
if(x<=27&&y>=coast){let island=blob(x,y,10,64,6.8,4.8,1);let peninsula=(x>=20&&x<=27&&y<=62);if(!island&&!peninsula&&!ROADS.has(k))return'water'}
// Erdmassiv: organischer Bergring; der südwestliche Pass bleibt frei.
let dx=x-84,dy=y-66,dist=Math.sqrt(dx*dx+dy*dy),mountWob=1.5*Math.sin(x*.42)+1.2*Math.sin(y*.51);if(dist>=4.5&&dist<=13+mountWob&&x>=68&&y>=50){let pass=(y>=61&&y<=64&&x>=68&&x<=82);if(!pass&&!ROADS.has(k))return'mountain'}
// Feuerreich: mehrere überlappende Lava-/Vulkanflächen statt Rechteck.
if(blob(x,y,84,10,14,11,1)||blob(x,y,93,18,8,9,1)||blob(x,y,75,17,7,8,1)){return'volcano'}
// Eisreich mit unregelmäßiger Südgrenze.
let iceEdge=15+Math.round(3*Math.sin(x*.22)+2*Math.sin(x*.47));if(x>=28&&x<=70&&y<=iceEdge&&blob(x,y,50,5,25,16,1))return'snow';
// Düsterwald klar westlich und nördlicher – nicht mehr als Sperre zum Wasserdorf.
if((blob(x,y,9,34,14,17,1)||blob(x,y,17,27,9,11,1))&&y<51&&x<27)return'dark';
// Donnerwüste im Osten mit ausgefransten Grenzen.
if((blob(x,y,90,36,17,18,1)||blob(x,y,80,42,10,12,1))&&x>70&&y>20&&y<56)return'desert';
let river1=(x===31+Math.round(3*Math.sin(y/5)))&&y>=12&&y<=58;let river2=(y===49+Math.round(3*Math.sin(x/7)))&&x>=29&&x<=70;if((river1||river2)&&!ROADS.has(k))return'river';
// Normale Wälder als mehrere organische Waldinseln/Landstriche.
if(blob(x,y,21,13,11,10,1)||blob(x,y,62,56,12,14,1)||blob(x,y,36,64,11,11,1)||blob(x,y,39,27,8,8,1)||blob(x,y,27,45,7,10,1))return'forest';
if(ROADS.has(k))return'road';return'grass'}
function terrainName(t){return{road:'Weg',grass:'Wiese',forest:'Wald',dark:'Düsterwald',desert:'Wüste',snow:'Eisfeld',mountain:'Berg',river:'Fluss',water:'Meer',volcano:'Vulkangebiet'}[t]||t}
const cities=[['Hauptstadt',50,50],['Eisdorf',50,3],['Feuerdorf',91,10],['Donnerdorf',96,50],['Erddorf',90,90],['Winddorf',50,96],['Wasserdorf',10,90],['Schattendorf',3,50],['Lichtdorf',9,10]];
const colors=['#e5c56b','#78cbed','#ef6a3a','#d6ad46','#9b8558','#7cbf86','#428fdf','#8464b6','#e8d99d'];
const originalTerrain=terrain,oldCities=Object.entries(MAP_CITIES);
const roads=new Set();cities.slice(1).forEach(c=>lineRoad(roads,[50,50],[c[1],c[2]]));
// Project the existing biomes into the kingdom coordinate system.
const projectY=y=>Math.round(y*74/99);
const biomes=Array.from({length:10000},(_,i)=>originalTerrain(i%100,projectY(Math.floor(i/100))));
// Remove traces of the old road grid from the projected background. Roads are
// drawn separately; reconstruct the terrain under old paths from nearby land.
const projected=biomes.slice();for(let y=0;y<100;y++)for(let x=0;x<100;x++){if(projected[y*100+x]!=='road')continue;const counts={};for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>99||ny>99)continue;const t=projected[ny*100+nx];if(t!=='road')counts[t]=(counts[t]||0)+1/(1+Math.abs(dx)+Math.abs(dy))}biomes[y*100+x]=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0]||'grass'}

Object.keys(MAP_CITIES).forEach(k=>delete MAP_CITIES[k]);
cities.forEach((c,i)=>MAP_CITIES[c[1]+','+c[2]]={name:c[0],kind:['Hauptstadt','Eis','Feuer','Donner','Erde','Wind','Wasser','Schatten','Licht'][i]});
terrain=function(x,y){if(x<0||y<0||x>99||y>99)return'water';if(MAP_CITIES[x+','+y]||roads.has(x+','+y))return'road';return biomes[y*100+x]==='road'?'grass':biomes[y*100+x]||'grass'};
// Render once at native pixel resolution. Shared noise creates continuous landforms,
// while displaced silhouettes avoid repeated tile patterns.
const base=document.createElement('canvas');base.width=base.height=2400;const b=base.getContext('2d');
const UNIT=24;
function noise(x,y){let n=Math.imul(x+17,374761393)^Math.imul(y+53,668265263);n=Math.imul(n^(n>>>13),1274126177);return(n>>>0)/4294967296}
function smoothNoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);return(noise(ix,iy)*(1-sx)+noise(ix+1,iy)*sx)*(1-sy)+(noise(ix,iy+1)*(1-sx)+noise(ix+1,iy+1)*sx)*sy}
const palette={grass:[126,151,88],road:[139,157,93],forest:[75,112,68],dark:[66,77,83],desert:[198,167,105],snow:[202,220,207],mountain:[125,139,112],river:[71,139,145],water:[49,111,125],volcano:[108,91,76]};
function ground(x,y){const tx=Math.max(0,Math.min(99,Math.floor(x))),ty=Math.max(0,Math.min(99,Math.floor(y)));let t=terrain(tx,ty);if(t==='road'){t=biomes[ty*100+tx];if(t==='road')t='grass'}return t}
// A fine pixel mosaic with warped biome boundaries and broad patches of light.
const pixels=b.createImageData(1200,1200);
for(let py=0;py<1200;py++)for(let px=0;px<1200;px++){
 const x=px/12,y=py/12,warpX=(smoothNoise(x*.65,y*.65)-.5)*.68,warpY=(smoothNoise(x*.65+81,y*.65+21)-.5)*.68,t=ground(x+warpX,y+warpY),color=palette[t];
 const broad=smoothNoise(x*.12,y*.12),fine=smoothNoise(x*1.3,y*1.3),grain=noise(px,py),light=(broad-.5)*27+(fine-.5)*12+(grain-.5)*5;
 const at=(py*1200+px)*4;for(let c=0;c<3;c++)pixels.data[at+c]=Math.max(0,Math.min(255,color[c]+light));pixels.data[at+3]=255;
}
const mosaic=document.createElement('canvas');mosaic.width=mosaic.height=1200;mosaic.getContext('2d').putImageData(pixels,0,0);b.imageSmoothingEnabled=false;b.drawImage(mosaic,0,0,2400,2400);
function polygon(points,fill){b.fillStyle=fill;b.beginPath();points.forEach(([x,y],i)=>i?b.lineTo(x,y):b.moveTo(x,y));b.closePath();b.fill()}
function tree(x,y,size,dark=false,pine=false){
 b.save();b.translate(Math.round(x),Math.round(y));b.scale(size/20,size/20);
 b.fillStyle='#233e342e';b.fillRect(-7,0,20,5);b.fillStyle='#635c3e';b.fillRect(-1,-3,3,8);
 if(pine){polygon([[-9,-2],[-5,-7],[-7,-7],[-3,-13],[-5,-13],[0,-23],[5,-13],[3,-13],[8,-7],[5,-7],[10,-2]],dark?'#2d4143':'#365d43');polygon([[-7,-3],[-2,-9],[-4,-9],[0,-20],[1,-12],[4,-10],[1,-10],[5,-4]],dark?'#56625b':'#64835b');b.fillStyle=dark?'#6c7770':'#9aaa78';b.fillRect(-1,-17,2,3)}
 else{polygon([[-9,-2],[-12,-7],[-11,-13],[-7,-15],[-6,-20],[1,-23],[7,-20],[8,-15],[12,-12],[11,-5],[6,-2]],dark?'#293d40':'#31583b');polygon([[-10,-8],[-8,-14],[-4,-15],[-4,-20],[2,-21],[7,-17],[5,-13],[9,-11],[6,-6],[1,-5],[-2,-8]],dark?'#465855':'#52784b');b.fillStyle=dark?'#657467':'#8ba063';b.fillRect(-4,-18,5,3);b.fillRect(-7,-13,3,3);b.fillStyle=dark?'#354a49':'#3e663e';b.fillRect(3,-9,5,3)}b.restore();
}
function mountain(x,y,size,snow=false,fire=false){b.save();b.translate(Math.round(x),Math.round(y));b.scale(size/40,size/40);polygon([[-22,5],[-8,-5],[16,-3],[26,8],[1,13]],'#34483c35');polygon([[-22,5],[-15,-4],[-12,-4],[-4,-23],[1,-29],[5,-25],[12,-9],[16,-7],[23,6]],fire?'#504d46':'#677568');polygon([[-22,5],[-15,-4],[-12,-4],[-4,-23],[1,-29],[-1,-11],[-5,-8],[-7,0],[-2,4]],fire?'#837360':'#a0ab8b');polygon([[1,-29],[5,-25],[12,-9],[8,-12],[7,-7],[3,-15],[-1,-11]],snow?'#e5ead5':fire?'#e6b57a':'#d1d3b2');polygon([[-7,0],[-4,-7],[1,-12],[0,-2],[6,3],[14,6]],fire?'#685a49':'#88947a');if(fire){b.fillStyle='#eea35f';b.fillRect(0,-21,2,9);b.fillStyle='#c97849';b.fillRect(2,-12,2,7)}b.restore()}
// Quiet details in the clearings and waves, rather than a symbol on every cell.
for(let y=0;y<100;y++)for(let x=0;x<100;x++){
 const t=ground(x+.5,y+.5),n=noise(x+71,y+23),px=(x+.2+noise(x,y)*.6)*UNIT,py=(y+.2+noise(y,x)*.6)*UNIT;
 if((t==='water'||t==='river')&&n>.55){b.fillStyle='#a1d2c14c';b.fillRect(px,py,5+n*10,2);b.fillStyle='#204e6930';b.fillRect(px+5,py+4,10,2)}
 if(t==='grass'&&n>.84){b.fillStyle='#b8be803e';b.fillRect(px,py,8,2);b.fillStyle='#477a4d60';b.fillRect(px+2,py-3,2,4);b.fillRect(px+6,py-2,2,3);if(n>.97){b.fillStyle='#dbcca2';b.fillRect(px+9,py-3,2,2)}}
 if(t==='desert'&&n>.6){b.strokeStyle='#f3d99c44';b.lineWidth=2;b.beginPath();b.moveTo(px-8,py+3);b.quadraticCurveTo(px,py-2,px+14,py);b.stroke()}
 if(t==='snow'&&n>.8){b.fillStyle='#f0f1dc90';b.fillRect(px,py,5,2);b.fillRect(px+6,py+4,9,2)}
}
// Narrow, connected routes. These are the actual traversable road cells.
const allRoads=new Set(roads);for(let y=0;y<100;y++)for(let x=0;x<100;x++)if(terrain(x,y)==='road')allRoads.add(x+','+y);
cities.slice(1).forEach(c=>{let x=50,y=50,guard=0;const path=[[x,y]];while((x!==c[1]||y!==c[2])&&guard++<600){if(x!==c[1]&&((x+y+guard)%5!==0||y===c[2]))x+=Math.sign(c[1]-x);else if(y!==c[2])y+=Math.sign(c[2]-y);path.push([x,y])}for(const [color,lineWidth]of [['#68764b66',7],['#d7c99a',3.5]]){b.strokeStyle=color;b.lineWidth=lineWidth;b.lineCap='round';b.lineJoin='round';b.beginPath();b.moveTo((path[0][0]+.5)*UNIT,(path[0][1]+.5)*UNIT);for(let i=1;i<path.length-1;i++){const p=path[i],n=path[i+1];b.quadraticCurveTo((p[0]+.5)*UNIT,(p[1]+.5)*UNIT,((p[0]+n[0])/2+.5)*UNIT,((p[1]+n[1])/2+.5)*UNIT)}const last=path[path.length-1];b.lineTo((last[0]+.5)*UNIT,(last[1]+.5)*UNIT);b.stroke()}});
// Trees vary in spacing, height and silhouette. Paint from north to south.
for(let y=0;y<200;y++)for(let x=0;x<200;x++){
 const wx=x/2+noise(x,y)*.45,wy=y/2+noise(y+44,x)*.45,t=ground(wx,wy),n=noise(x+301,y+49),tx=Math.floor(wx),ty=Math.floor(wy);
 if(allRoads.has(tx+','+ty)||MAP_CITIES[tx+','+ty])continue;
 const forest=t==='forest'||t==='dark',patch=smoothNoise(wx*.35,wy*.35);
 if((forest&&n>(patch>.5?.22:.46))||(t==='grass'&&patch>.69&&n>.87)||(t==='snow'&&wy>12&&n>.94))tree(wx*UNIT,wy*UNIT,forest?15+n*12:12+n*9,t==='dark',t==='snow'||n>.65);
}
// Larger overlapping peaks form ridgelines, with light on their western slopes.
for(let y=0;y<100;y++)for(let x=0;x<100;x++){
 const t=ground(x+.5,y+.5),n=noise(x+513,y+87);if(allRoads.has(x+','+y)||MAP_CITIES[x+','+y])continue;
 if(t==='mountain'&&n>.48)mountain((x+.3+noise(x,y)*.5)*UNIT,(y+.7)*UNIT,39+n*35,true);
 if(t==='volcano'&&n>.97&&Math.hypot(x-85,y-15)>5)mountain((x+.5)*UNIT,(y+.7)*UNIT,23+noise(y+31,x+4)*26,false,true);
}
// Lava channels tie the volcanic fields together instead of scattering identical peaks.
const lavaPaths=[[[85,15],[88,19],[87,24],[93,29]],[[85,15],[82,19],[78,21],[75,24]],[[85,15],[90,15],[94,19],[96,25]],[[85,15],[84,11],[81,7]]];
for(const path of lavaPaths){const segments=[];for(let j=1;j<path.length;j++){const from=path[j-1],to=path[j],steps=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])*5);for(let i=0;i<steps;i++){const f=i/steps,g=(i+1)/steps,x=from[0]+(to[0]-from[0])*f+Math.sin(f*Math.PI*3+j)*.25,y=from[1]+(to[1]-from[1])*f,x2=from[0]+(to[0]-from[0])*g+Math.sin(g*Math.PI*3+j)*.25,y2=from[1]+(to[1]-from[1])*g;segments.push(ground(x,y)==='volcano'&&!allRoads.has(Math.floor(x)+','+Math.floor(y))?[x,y,x2,y2]:null)}}for(const [color,w]of [['#372f2e',13],['#9a4d35',8],['#dc8450',4],['#f3bc72',2]]){b.strokeStyle=color;b.lineWidth=w;b.lineJoin='round';b.beginPath();let connected=false;for(const seg of segments){if(!seg){connected=false;continue}const [x,y,x2,y2]=seg;if(!connected)b.moveTo(x*UNIT,y*UNIT);b.lineTo(x2*UNIT,y2*UNIT);connected=true}b.stroke()}}
// One recognisable volcanic massif, with a caldera and lit fissures.
{const x=85*UNIT,y=15*UNIT;b.save();b.translate(x,y);polygon([[-73,36],[-38,-5],[-25,-46],[-13,-54],[13,-54],[28,-36],[39,-2],[75,36],[28,49],[-25,45]],'#493e37');polygon([[-73,36],[-38,-5],[-25,-46],[-13,-54],[-19,-19],[-36,5],[-43,30],[-5,38]],'#8c7355');polygon([[13,-54],[28,-36],[39,-2],[75,36],[28,49],[11,23],[18,0],[5,-25]],'#5d4c3e');polygon([[-25,-46],[-13,-54],[13,-54],[26,-39],[8,-32],[-13,-35]],'#2e2c2a');polygon([[-17,-44],[-9,-49],[10,-49],[17,-42],[5,-37],[-8,-39]],'#db8050');b.fillStyle='#f1bd74';b.fillRect(-6,-45,12,3);polygon([[0,-35],[7,-25],[3,-8],[11,1],[8,19],[18,34],[13,36],[3,19],[5,2],[-2,-7],[3,-24],[-5,-35]],'#de8850');b.fillStyle='#f2bc70';b.fillRect(1,-21,2,12);b.fillRect(6,6,2,10);b.restore()}

// Small settlements are part of the landscape and remain crisp when zooming in.
function house(x,y,roof){b.fillStyle='#293f3633';b.fillRect(x-5,y+2,20,6);b.fillStyle='#d5c8a1';b.fillRect(x-6,y-7,13,13);b.fillStyle='#a89976';b.fillRect(x+2,y-7,5,13);polygon([[x-9,y-7],[x,y-15],[x+10,y-7]],roof);b.fillStyle='#4e6551';b.fillRect(x-1,y,3,6);b.fillRect(x-4,y-5,2,3)}
cities.forEach((c,i)=>{const px=(c[1]+.5)*UNIT,py=(c[2]+.5)*UNIT;b.fillStyle='#c6bc8e';b.beginPath();b.ellipse(px,py+3,i?23:34,i?13:20,0,0,Math.PI*2);b.fill();house(px-16,py+9,i===1?'#71969b':i===2?'#a76d50':'#8b785c');house(px+17,py-1,i===7?'#6d657b':'#92765b');if(i===0){house(px-20,py-16,'#788a70');house(px+25,py+17,'#92765b')}b.fillStyle='#756e55';b.fillRect(px-9,py-19,18,26);b.fillStyle='#ded6b5';b.fillRect(px-9,py-19,13,23);b.fillStyle='#bec1a0';b.fillRect(px-12,py-24,7,26);b.fillRect(px+5,py-24,7,26);b.fillStyle=colors[i];b.fillRect(px-12,py-28,7,6);b.fillRect(px+5,py-28,7,6);b.fillRect(px-4,py-22,8,6);b.fillStyle='#3e5650';b.fillRect(px-2,py-4,5,10)});


return {canvas:base,width:100,height:100,tileSize:24,
 cities:cities.map((c,i)=>({name:c[0],x:c[1],y:c[2],kind:MAP_CITIES[c[1]+','+c[2]].kind,color:colors[i]})),
 terrainAt:terrain,biomeAt:(x,y)=>biomes[y*100+x]||'grass',
 terrainNames:{road:'Weg',grass:'Wiese',forest:'Wald',dark:'Düsterwald',desert:'Wüste',snow:'Eisfeld',mountain:'Berg',river:'Fluss',water:'Meer',volcano:'Vulkangebiet'},
 roads:[...allRoads].map(s=>{const [x,y]=s.split(',').map(Number);return{x,y}})};
}window.FantasyWorldMap={create};})();
