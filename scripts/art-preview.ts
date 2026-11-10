/** Node-only contact sheets. No Electron, game state, browser, build or tests. */
import { readFile, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { PNG } from 'pngjs';
import { captureDir, captureKinds } from './capture-dirs';
import { PixelGrid, TOKENS as C, ramp, type Sprite } from '../src/art-next/core';
import { ICON_IDS, ICONS_16, ICONS_32, appNames } from '../src/art-next/icons';
import * as A from '../src/art-next/aftie';
import { CURSORS, BUSY_FRAMES, DRIP_FRAMES, type CursorAsset } from '../src/art-next/cursors';
import { TOAST_AVATAR_FRAME, NEW_ITEM_DOT_8, NEW_ITEM_DOT_16 } from '../src/art-next/notifications';
import { PORTRAIT_ENTRIES, PORTRAITS, MODEL_SHEETS } from '../src/art-next/portraits';
import { drawPortrait as currentPortrait } from '../src/engine/procedural/portrait';
import { portraitSpec, portraitSeeds } from '../src/content/portraits';
import { paintBeach as currentBeach } from '../src/engine/procedural/Wallpaper';
import { createBeachLayers, BEACH_TIMES, BEACH_LAYER_ORDER } from '../src/art-next/beach';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
if (process.cwd().toLowerCase() !== ROOT.toLowerCase()) throw new Error('Run this script from its own clone root.');
const OUT = join(ROOT, captureDir('artNext', { ...process.env, AFTERWORD_ART_OUTPUT: process.env.AFTERWORD_ART_OUTPUT || '.scratch/art-next' }));
const PRIVATE = join(ROOT, captureDir('artNextPrivate', { ...process.env, AFTERWORD_ART_PRIVATE_OUTPUT: captureKinds.artNextPrivate.tracked }));
const font: Record<string,string> = {
 A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',G:'01111/10000/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'111/010/010/010/010/010/111',J:'00111/00010/00010/00010/10010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/11001/10101/10011/10011/10001',O:'01110/10001/10001/10001/10001/10001/01110',P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/10101/01010',X:'10001/10001/01010/00100/01010/10001/10001',Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111',
 '0':'01110/10001/10011/10101/11001/10001/01110','1':'010/110/010/010/010/010/111','2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110','4':'10010/10010/10010/11111/00010/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110','6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110',
 '-':'00000/00000/00000/11111/00000/00000/00000','.':'0/0/0/0/0/1/1',':':'0/1/1/0/1/1/0','/':'00001/00001/00010/00100/01000/10000/10000','+':'00000/00100/00100/11111/00100/00100/00000','(':'001/010/100/100/100/010/001',')':'100/010/001/001/001/010/100',' ':'000/000/000/000/000/000/000',
};
function rgba(hex: string) {
  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) throw new Error('Invalid asset colour');
  return [1,3,5,7].map((n,i) => i===3&&hex.length===7 ? 255 : parseInt(hex.slice(n,n+2),16));
}
function rect(p: PNG,x: number,y: number,w: number,h: number,color: string) {
  const c=rgba(color);
  for(let yy=Math.max(0,Math.round(y));yy<Math.min(p.height,Math.round(y+h));yy++) for(let xx=Math.max(0,Math.round(x));xx<Math.min(p.width,Math.round(x+w));xx++) {
    const n=(yy*p.width+xx)*4, k=c[3]/255;
    for(let i=0;i<3;i++)p.data[n+i]=Math.round(c[i]*k+p.data[n+i]*(1-k));p.data[n+3]=255;
  }
}
function text(p:PNG,label:string,x:number,y:number,color:string=C.ink,scale=1) {
  for(const ch of label.toUpperCase()) {const rows=(font[ch]??font[' ']).split('/');rows.forEach((row,dy)=>[...row].forEach((v,dx)=>{if(v==='1')rect(p,x+dx*scale,y+dy*scale,scale,scale,color);}));x+=(rows[0].length+1)*scale;}
}
function checker(p:PNG,x:number,y:number,w:number,h:number,dark=false) {
  for(let yy=0;yy<h;yy+=8)for(let xx=0;xx<w;xx+=8)rect(p,x+xx,y+yy,Math.min(8,w-xx),Math.min(8,h-yy),(xx/8+yy/8)%2 ? (dark?'#4a3a58':'#e9e0e7') : (dark?C.ink:C.cream));
}
function blit(p:PNG,s:Sprite,x:number,y:number,scale=1) {
  s.rows.forEach((row,dy)=>[...row].forEach((key,dx)=>{const c=s.palette[key];if(c)rect(p,x+dx*scale,y+dy*scale,scale,scale,c);}));
}
function sheet(w:number,h:number,title:string,sub:string) {
  const p=new PNG({width:w,height:h});rect(p,0,0,w,h,'#f6efe9');rect(p,0,0,w,44,C.ink);text(p,title,14,9,C.cream,2);text(p,sub,14,30,C.mint);return p;
}
const files:{path:string;bytes:number;sha256:string}[]=[];
async function save(p:PNG,path:string) {const bytes=PNG.sync.write(p,{colorType:6});await mkdir(resolve(path,'..'),{recursive:true});await writeFile(path,bytes);files.push({path:relative(ROOT,path).replaceAll('\\','/'),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
function validate(s:Sprite,w?:number,h?:number) {
  if(!s.rows.length||s.rows.some(row=>row.length!==s.rows[0].length))throw new Error('Invalid sprite dimensions');
  if(w&&s.rows[0].length!==w||h&&s.rows.length!==h)throw new Error('Unexpected native dimensions');
  for(const row of s.rows)for(const key of row){if(!(key in s.palette))throw new Error('Unmapped sprite pixel');const c=s.palette[key];if(c)rgba(c);}
}
function literal(node:ts.Expression):any {
  if(ts.isStringLiteralLike(node))return node.text;
  if(node.kind===ts.SyntaxKind.NullKeyword)return null;
  if(ts.isArrayLiteralExpression(node))return node.elements.map(x=>literal(x as ts.Expression));
  if(ts.isObjectLiteralExpression(node))return Object.fromEntries(node.properties.map(p=>{if(!ts.isPropertyAssignment(p))throw new Error('Unexpected baseline syntax');return[p.name.getText().replace(/^['"]|['"]$/g,''),literal(p.initializer)];}));
  throw new Error('Unsupported current-art literal');
}
function variable(source:ts.SourceFile,name:string) {
  for(const stmt of source.statements)if(ts.isVariableStatement(stmt))for(const d of stmt.declarationList.declarations)if(d.name.getText()===name&&d.initializer)return literal(d.initializer);
  throw new Error('Missing current sprite data');
}
function target(grid:PixelGrid, offsetX=0) {
  return {fillStyle:C.ink as string|CanvasGradient|CanvasPattern,fillRect(x:number,y:number,w:number,h:number){grid.rect(x+offsetX,y,w,h,String(this.fillStyle));}};
}
function oldBeach(level:number,t=0) {
  const grid=new PixelGrid(320,180);let points:[number,number][]=[];
  const ctx={...target(grid),beginPath(){points=[];},moveTo(x:number,y:number){points.push([x,y]);},lineTo(x:number,y:number){points.push([x,y]);},fill(){grid.polygon(points,String(this.fillStyle));}};
  currentBeach(ctx as unknown as CanvasRenderingContext2D,level,t);return grid.sprite();
}
/** Minimal deterministic SVG rasterizer for the current CSS cursors, not new art. */
function rasterSvg(svg:string):Sprite {
  const p=new PixelGrid(32,32), matrices:((x:number,y:number)=>[number,number])[]=[(x,y)=>[x,y]];
  const attrs=(s:string)=>Object.fromEntries([...s.matchAll(/([\w-]+)\s*=\s*['"]([^'"]*)['"]/g)].map(m=>[m[1],m[2]]));
  for(const tag of svg.matchAll(/<\/?(?:g|path|rect|circle)\b[^>]*>/g)) {
    const value=tag[0];if(value.startsWith('</g')){matrices.pop();continue;}const a=attrs(value);
    if(value.startsWith('<g')) {const parent=matrices.at(-1)!,m=a.transform?.match(/rotate\(\s*([-\d.]+)[ ,]+([-\d.]+)[ ,]+([-\d.]+)\s*\)/);if(m){const angle=+m[1]*Math.PI/180,cx=+m[2],cy=+m[3];matrices.push((x,y)=>parent(cx+(x-cx)*Math.cos(angle)-(y-cy)*Math.sin(angle),cy+(x-cx)*Math.sin(angle)+(y-cy)*Math.cos(angle)));}else matrices.push(parent);continue;}
    const transform=matrices.at(-1)!;
    if(value.startsWith('<rect')){for(let y=+a.y||0;y<(+a.y||0)+ +a.height;y++)for(let x=+a.x||0;x<(+a.x||0)+ +a.width;x++){const [xx,yy]=transform(x,y);p.pixel(xx,yy,a.fill??C.ink);}continue;}
    if(!a.d)continue;
    const tokens=a.d.match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/g)??[];
    let i=0,cmd='',x=0,y=0,start:[number,number]=[0,0],points:[number,number][]=[];
    const flush=()=>{if(!points.length)return;const pts=points.map(([px,py])=>transform(px,py));if(a.fill&&a.fill!=='none')p.polygon(pts,a.fill);if(a.stroke){const radius=(+(a['stroke-width']??1))/2;for(let j=1;j<pts.length;j++){const [x1,y1]=pts[j-1],[x2,y2]=pts[j],steps=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)*2));for(let q=0;q<=steps;q++)p.ellipse(x1+(x2-x1)*q/steps,y1+(y2-y1)*q/steps,radius,radius,a.stroke);}}points=[];};
    while(i<tokens.length){if(/[a-z]/i.test(tokens[i]))cmd=tokens[i++];const relative=cmd===cmd.toLowerCase(),c=cmd.toUpperCase();if(c==='Z'){points.push(start);flush();x=start[0];y=start[1];cmd='';continue;}const num=()=>+tokens[i++];const xy=():[number,number]=>{const xx=num(),yy=num();return[xx+(relative?x:0),yy+(relative?y:0)];};
      if(c==='M'){flush();[x,y]=xy();start=[x,y];points.push([x,y]);cmd=relative?'l':'L';}
      else if(c==='L'){[x,y]=xy();points.push([x,y]);}
      else if(c==='H'){x=num()+(relative?x:0);points.push([x,y]);}
      else if(c==='V'){y=num()+(relative?y:0);points.push([x,y]);}
      else if(c==='Q'){const [cx,cy]=xy(),[ex,ey]=xy(),sx=x,sy=y;for(let q=1;q<=16;q++){const t=q/16;points.push([(1-t)**2*sx+2*(1-t)*t*cx+t*t*ex,(1-t)**2*sy+2*(1-t)*t*cy+t*t*ey]);}x=ex;y=ey;}
      else throw new Error('Unsupported current cursor path command');
    }flush();
  }return p.sprite();
}
async function main() {
  await mkdir(OUT,{recursive:true});await mkdir(PRIVATE,{recursive:true});
  // Local-only ignore: source artwork is committed, private comparison captures are not.
  const exclude=join(ROOT,'.git/info/exclude'),existing=await readFile(exclude,'utf8');
  if(!existing.includes('/audit/screenshots/SPOILERS/art-next/'))await writeFile(exclude,existing+'\n/audit/screenshots/SPOILERS/art-next/\n');
  const src=ts.createSourceFile('PixelSprite.tsx',await readFile(join(ROOT,'src/engine/sprites/PixelSprite.tsx'),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const shapes=variable(src,'shapes') as Record<string,string[]>;
  const baseline=variable(src,'AFTIE') as Sprite;
  const iconPalette={'.':null,k:C.ink,y:C.butter,w:C.cream,l:C.lilac,m:C.mint,p:C.hotpink};
  const oldIcon=(name:string):Sprite=>({palette:iconPalette,rows:[...Array(4).fill('................'),...(shapes[name]??shapes[name==='Notebook'?'Notes':name==='Document'?'Text File':'My Files']),...Array(4).fill('................')]});
  const present=new Set([...Object.keys(shapes),...appNames]);
  let assetsChecked=0;
  for(let page=0;page<Math.ceil(ICON_IDS.length/16);page++){
    const ids=ICON_IDS.slice(page*16,page*16+16),p=sheet(960,44+Math.ceil(ids.length/4)*148,`ICON STUDY ${page+1}`,'CURRENT 16X3 / NEW 16X3 / NEW 32X2 - INTEGER SCALE');
    ids.forEach((id,i)=>{const x=(i%4)*240,y=56+Math.floor(i/4)*148;text(p,/[._]/.test(id)?'Document variant':id,x+10,y);checker(p,x+10,y+22,220,100);const old=oldIcon(id);blit(p,old,x+14,y+38,3);blit(p,ICONS_16[id],x+82,y+38,3);blit(p,ICONS_32[id],x+150,y+30,2);text(p,present.has(id)||id==='Document'?'CURRENT':'FALLBACK',x+10,y+126);text(p,'16',x+92,y+126);text(p,'32',x+177,y+126);validate(ICONS_16[id],16,16);validate(ICONS_32[id],32,32);assetsChecked+=2;});
    await save(p,join(OUT,`icons-${page+1}.png`));
  }
  const nativeIcons=sheet(960,44+Math.ceil(ICON_IDS.length/8)*90,'NATIVE ICON SCALE','CURRENT16 / NEW16 / NEW32 AT EXACT1X - I01 ONWARD MATCH ICON SHEET ORDER');
  ICON_IDS.forEach((id,i)=>{const x=(i%8)*120,y=54+Math.floor(i/8)*90;text(nativeIcons,`I${String(i+1).padStart(2,'0')}`,x+8,y);checker(nativeIcons,x+8,y+16,104,48);blit(nativeIcons,oldIcon(id),x+12,y+30);blit(nativeIcons,ICONS_16[id],x+44,y+30);blit(nativeIcons,ICONS_32[id],x+76,y+22);});await save(nativeIcons,join(OUT,'icons-native.png'));
  const paletteSheet=sheet(760,56+Object.keys(C).length*40,'PALETTE RAMPS','SHADOW / BASE / LIGHT / SPECULAR - SHARED TOKEN DERIVATION');
  Object.entries(C).forEach(([name,base],i)=>{const y=54+i*40;text(paletteSheet,name,12,y+10);ramp(base).forEach((color,j)=>{rect(paletteSheet,145+j*145,y,135,24,color);text(paletteSheet,color.slice(1),153+j*145,y+27);});});await save(paletteSheet,join(OUT,'palette-ramps.png'));
  for(const state of ['clean','hollow','red'] as const){
    const small=state==='clean'?A.AFTIE_FRAMES_24:state==='hollow'?A.AFTIE_HOLLOW_24:A.AFTIE_CORRUPTED_24;
    const big=state==='clean'?A.AFTIE_FRAMES_64:state==='hollow'?A.AFTIE_HOLLOW_64:A.AFTIE_CORRUPTED_64;
    const p=sheet(700,44+A.AFTIE_POSES.length*148,`AFTIE - ${state}`,'CURRENT 24X3 / NEW 24X3 / NEW 64X2 - STATIC FRAME INDEX');
    A.AFTIE_POSES.forEach((pose,i)=>{const y=54+i*148;text(p,pose,12,y+12);checker(p,120,y,560,136);let old=baseline;
      if(pose==='look')old={...baseline,rows:baseline.rows.map((row,y)=>y===8||y===9?'..kwwwwkkwwwwkkwwwwk....':row)};
      if(state!=='clean') {const g=new PixelGrid(24,24);old.rows.forEach((r,y)=>[...r].forEach((k,x)=>{const c=old.palette[k];if(c)g.pixel(x,y,k==='y'?C.blood:c);}));g.rect(7,8,4,4,C.ink).rect(13,8,4,4,C.ink).rect(8,9,2,2,'#fffaf6').rect(14,9,2,2,'#fffaf6').rect(8,14,9,1,C.ink);old=g.sprite();}
      blit(p,old,144,y+24,3);blit(p,small[pose],290,y+24,3);blit(p,big[pose],480,y+4,2);validate(small[pose],24,24);validate(big[pose],64,64);assetsChecked+=2;
    });await save(p,join(OUT,`aftie-${state}.png`));
  }
  const css=await readFile(join(ROOT,'src/styles/global.css'),'utf8');
  const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(m=>{const url=m[2].match(/cursor:\s*url\("(data:image\/svg\+xml,[^"]+)"\)/);return url?[{selector:m[1].trim(),svg:decodeURIComponent(url[1].slice('data:image/svg+xml,'.length))}]:[];});
  const priorCursor=(name:string,frame=0)=>{
    const found=rules.find(r=>name==='arrow'?r.selector==='.stage':name==='hand'?r.selector.includes('.stage button'):name==='i-beam'?r.selector.includes('.stage textarea'):name==='drag'?r.selector.includes('.stage[data-dragging]'):name==='busy'?r.selector.includes(`[data-busy="${frame}"]`):r.selector.includes(`[data-drip="${frame}"]`));
    return found?rasterSvg(found.svg):null;
  };
  const cursors=sheet(1040,44+6*152,'CURSOR STUDY','CURRENT CSS SVG RASTER / NEW ON LIGHT / NEW ON DARK - X3');
  Object.entries(CURSORS).forEach(([name,asset],i)=>{const y=54+i*152;text(cursors,name,12,y+12);text(cursors,`HOT ${asset.hotspot.join(' ')}`,12,y+30);const old=priorCursor(name);checker(cursors,190,y,120,120);checker(cursors,440,y,120,120);checker(cursors,690,y,120,120,true);if(old)blit(cursors,old,202,y+12,3);else text(cursors,'NO PRIOR',190,y+50);blit(cursors,asset.sprite,452,y+12,3);blit(cursors,asset.sprite,702,y+12,3);validate(asset.sprite,32,32);const [hx,hy]=asset.hotspot;if(!asset.sprite.palette[asset.sprite.rows[hy][hx]]&&name!=='busy')throw new Error('Cursor hotspot is transparent');assetsChecked++;});
  await save(cursors,join(OUT,'cursors.png'));
  const cursorFrames=sheet(1040,44+2*164,'CURSOR FRAME STRIPS','BUSY 110MS / DRIP 260MS - CURRENT ABOVE NEW');
  for(const [name,frames,row]of [['busy',BUSY_FRAMES,0],['drip',DRIP_FRAMES,1]] as const)frames.forEach((a,i)=>{const x=100+i*220,y=54+row*164;checker(cursorFrames,x,y,160,144);const old=priorCursor(name,i);if(old)blit(cursorFrames,old,x+10,y+8,2);blit(cursorFrames,a.sprite,x+85,y+74,2);text(cursorFrames,`${name} ${i}`,x,y+146);validate(a.sprite,32,32);assetsChecked++;});
  await save(cursorFrames,join(OUT,'cursor-frames.png'));
  const notify=sheet(900,300,'NOTIFICATION ASSETS','NEW ART ONLY - CURRENT TOAST HAS NO STANDALONE AVATAR FRAME OR DOT SPRITE');
  checker(notify,20,64,860,210);blit(notify,TOAST_AVATAR_FRAME,45,90,4);blit(notify,NEW_ITEM_DOT_8,320,110,8);blit(notify,NEW_ITEM_DOT_16,520,100,6);text(notify,'40PX / 28PX APERTURE',30,264);text(notify,'8PX',330,230);text(notify,'16PX',535,230);for(const s of [TOAST_AVATAR_FRAME,NEW_ITEM_DOT_8,NEW_ITEM_DOT_16]){validate(s);assetsChecked++;}await save(notify,join(OUT,'notifications.png'));
  for(let level=0;level<6;level++){
    const layers=createBeachLayers(level,2),p=sheet(1320,500,`WALLPAPER LEVEL ${level}`,'CURRENT / NEW COMPOSITE AT X2 - SAME TIME SAMPLE');
    blit(p,oldBeach(level,2),10,64,2);for(const layer of BEACH_LAYER_ORDER){validate(layers[layer],320,180);blit(p,layers[layer],670,64,2);assetsChecked++;}text(p,'CURRENT',10,450);text(p,'NEW',670,450);await save(p,join(OUT,`wallpaper-level-${level}.png`));
  }
  for(const time of BEACH_TIMES){const p=sheet(1320,1260,`WALLPAPER ${time}`,'ALL SIX LEVELS / FOUR INDEPENDENT TRANSPARENT LAYERS - SEE MANIFEST');for(let level=0;level<6;level++){const x=10+(level%2)*660,y=64+Math.floor(level/2)*400;const layers=createBeachLayers(level,2,undefined,time);for(const layer of BEACH_LAYER_ORDER){validate(layers[layer],320,180);blit(p,layers[layer],x,y,2);assetsChecked++;}text(p,`LEVEL ${level}`,x,y+366);}await save(p,join(OUT,`wallpaper-time-${time}.png`));}
  for(const level of [0,5]){const layers=createBeachLayers(level,2),p=sheet(1320,850,`PARALLAX LAYERS ${level}`,'SKY / SEA / SAND / FOREGROUND - CHECKER SHOWS TRANSPARENCY');BEACH_LAYER_ORDER.forEach((key,i)=>{const x=10+(i%2)*660,y=64+Math.floor(i/2)*390;checker(p,x,y,640,360);blit(p,layers[key],x,y,2);text(p,key,x,y+366);});await save(p,join(OUT,`wallpaper-layers-${level}.png`));}
  // Portraits can expose visual correspondences. They NEVER go under .scratch/.
  for(let page=0;page<Math.ceil(PORTRAIT_ENTRIES.length/6);page++){
    const entries=PORTRAIT_ENTRIES.slice(page*6,page*6+6),p=sheet(1020,44+Math.ceil(entries.length/3)*256,`PRIVATE PORTRAITS ${page+1}`,'CONFIDENTIAL VISUAL MODEL INDEX - CURRENT / NEW AT X3');
    entries.forEach(({id,seed,sprite},i)=>{const x=(i%3)*340,y=56+Math.floor(i/3)*256;text(p,id,x+12,y);checker(p,x+12,y+22,316,204);const g=new PixelGrid(48,48);currentPortrait(target(g,4),portraitSpec(seed));blit(p,g.sprite(),x+20,y+44,3);blit(p,sprite,x+180,y+44,3);text(p,'CURRENT',x+20,y+230);text(p,'NEW',x+180,y+230);validate(sprite,48,48);assetsChecked++;});await save(p,join(PRIVATE,`portraits-${page+1}.png`));
  }
  for(const seed of portraitSeeds){if(!PORTRAITS[seed])throw new Error('Missing portrait alias');validate(PORTRAITS[seed],48,48);}
  // Ensure all current sprite/icon IDs remain addressable. No game test suite is run.
  for(const name of [...Object.keys(shapes),...appNames])if(!ICONS_16[name]||!ICONS_32[name])throw new Error('Missing icon identifier');
  const newSources=(await readdir(join(ROOT,'src/art-next'))).filter(p=>/\.tsx?$/.test(p));
  for(const file of [...newSources.map(p=>join(ROOT,'src/art-next',p)),fileURLToPath(import.meta.url)]){
    const parsed=ts.transpileModule(await readFile(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}});
    if(parsed.diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error))throw new Error('New art source syntax validation failed');
  }
  // Type-check only this added asset/preview entry set, without emitting files or
  // invoking the project build. Imports are read for types; nothing is executed.
  const program=ts.createProgram([...newSources.map(p=>join(ROOT,'src/art-next',p)),fileURLToPath(import.meta.url)],{
    target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
    jsx:ts.JsxEmit.ReactJSX,strict:true,esModuleInterop:true,skipLibCheck:true,noEmit:true,
    types:['node'],lib:['lib.es2022.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts'],
  });
  const diagnostics=ts.getPreEmitDiagnostics(program).filter(d=>d.category===ts.DiagnosticCategory.Error);
  if(diagnostics.length) {
    console.error(JSON.stringify({artTypeErrors:diagnostics.map(d=>({file:d.file?relative(ROOT,d.file.fileName).replaceAll('\\','/'):'options',line:d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:0,code:d.code}))}));
    throw new Error('Added art/preview type validation failed');
  }
  await writeFile(join(PRIVATE,'model-sheets.json'),JSON.stringify(MODEL_SHEETS,null,2)+'\n');
  // Older runs of this same preview used the ordinary folder for neutral model
  // metadata. Keep the entire visual-model reference together in the private root.
  await unlink(join(OUT,'model-sheets.json')).catch(error=>{if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;});
  const manifest={branch:execFileSync('git',['branch','--show-current'],{cwd:ROOT,encoding:'utf8'}).trim(),baseCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim(),assetsChecked,iconIds:ICON_IDS.length,portraitModels:PORTRAIT_ENTRIES.length,portraitAliases:portraitSeeds.length,wallpaperVariantCombinations:24,newSourceFiles:newSources.length,syntax:'PASS',addedSourceTypes:'PASS',dimensions:'PASS',paletteKeys:'PASS',hotspots:'PASS',baseline:'Current icon rows extracted via TS AST; portrait and beach pure painters; current CSS cursor paths rasterized with quadratic sampling. No browser renders. Existing fallback and missing prior standalone frames are marked.',gameRun:false,testsRun:false,buildRun:false,files};
  await writeFile(join(OUT,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log(JSON.stringify({contactSheets:files.length,assetsChecked,iconIds:ICON_IDS.length,portraitModels:PORTRAIT_ENTRIES.length,wallpaperVariants:24,validation:'PASS',ordinaryOutput:'.scratch/art-next/',privatePortraitOutput:relative(ROOT, PRIVATE)}));
}
main().catch(error=>{console.error('Art preview failed:',error instanceof Error?error.message:'unknown error');process.exitCode=1;});
