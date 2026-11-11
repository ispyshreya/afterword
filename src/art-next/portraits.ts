/** Standalone replacement portrait renderer. Authored identity data stays in content. */
import { portraitSeeds, portraitSpec } from "../content/portraits";
import type { FaceShape, HairStyle, PixelTarget, PortraitSpec } from "../engine/procedural/portrait";
export type { FaceShape, HairStyle, PixelTarget, PortraitSpec } from "../engine/procedural/portrait";
export { hashedSpec } from "../engine/procedural/portrait";

export type PortraitSprite = { palette: Record<string, string | null>; rows: string[] };
export const SCAR_COLOR = "#b4566a";
export const SCAR_PIXELS: [number, number][] = [[16,14],[15,15],[15,16],[15,17],[16,18]];
const INK = "#3b2e4a", CREAM = "#fff6ec";
const SHAPES: Record<FaceShape, number[]> = {
  oval: [6,7,8,9,9,9,10,10,10,10,10,10,10,10,9,9,9,8,8,7,6,5,4,3],
  heart: [7,8,9,10,10,10,10,11,11,11,10,10,10,9,9,8,7,6,6,5,4,3,2,2],
  square: [8,9,9,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,9,9,9,8,7,6],
  long: [6,7,7,8,8,8,8,8,8,8,8,8,8,8,8,8,8,8,7,7,6,6,5,4],
  round: [6,8,9,10,10,11,11,11,11,11,11,11,11,10,10,10,9,9,8,7,6,5,4,3],
};
export const faceRows = (shape: FaceShape) => SHAPES[shape];
const rgb = (hex: string) => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
function mix(a: string,b: string,t: number) {
  const x=rgb(a),y=rgb(b);
  return "#"+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0")).join("");
}
/** Same signed amount convention as the current renderer. */
export const shade = (c: string, amount: number) => mix(c,amount<0?"#000000":"#ffffff",Math.min(1,Math.abs(amount)));
const mute = (c: string) => {
  const [r,g,b]=rgb(c),v=Math.round(r*.3+g*.59+b*.11).toString(16).padStart(2,"0");
  return mix(c,"#"+v+v+v,.55);
};

/**
 * The live renderer's 40x48 coordinate contract is retained exactly. A 48x48
 * avatar puts this at x=4, as Scene.Portrait already does. Integer fillRect only.
 */
export function drawPortrait(ctx: PixelTarget, spec: PortraitSpec) {
  const rect=(c:string,x:number,y:number,w=1,h=1,exact=false)=>{
    ctx.fillStyle=spec.sketch&&!exact?mute(c):c;
    ctx.fillRect(x,y,w,h);
  };
  const row=(c:string,y:number,l:number,r:number)=>rect(c,l,y,r-l+1);
  const skin=spec.skin, skinLight=mix(skin,CREAM,.20), skinShadow=mix(skin,"#754958",.24), skinDeep=mix(skin,INK,.35);
  const hair=spec.hair, hairLight=mix(hair,CREAM,.19), hairShadow=mix(hair,INK,.45), hairMid=mix(hair,CREAM,.08);
  const cloth=spec.clothingColor, clothLight=mix(cloth,CREAM,.24), clothShadow=mix(cloth,INK,.24), clothDeep=mix(cloth,INK,.46);
  const widths=SHAPES[spec.face];
  if(spec.sketch) {
    rect("#d9d6dc",0,0,40,48,true);
    rect("#b9b3bf",0,0,40,1,true);
    rect("#b9b3bf",0,47,40,1,true);
    // Sparse print-paper grain, never on the face or recognition marks.
    for(let y=4;y<44;y+=5) for(let x=(y%3)+2;x<38;x+=7) rect("#cecad2",x,y,1,1,true);
  }

  // Tapered shoulders and sleeves rather than a rectangular shirt block.
  for(let y=34;y<48;y++) {
    const inset=y===34?10:y===35?7:y===36?5:y===37?4:3;
    row(INK,y,inset,39-inset);
    row(cloth,y,inset+1,38-inset);
    rect(clothShadow,35-inset,y,4);
    if(y>36) rect(clothLight,inset+2,y,2);
  }
  rect(clothDeep,10,43,1,5); rect(clothShadow,29,42,1,6);
  rect(skinDeep,15,29,10,7);rect(skin,16,29,8,7);rect(skinLight,16,31,2,3);
  rect(skinShadow,18,32,6,2);
  if(spec.clothing==="tee") {
    rect(clothDeep,15,35,2,1);rect(clothDeep,17,36,6,1);rect(clothShadow,23,35,2,1);
    rect(clothLight,17,37,6,1);
  } else if(spec.clothing==="polo") {
    rect(clothDeep,15,34,10,3);rect(clothLight,14,34,4,2);rect(clothLight,22,34,4,2);
    rect(cloth,18,35,4,3);rect(clothDeep,20,37,1,5);rect(CREAM,20,38);rect(CREAM,20,41);
    // Neutral tiny ghost badge, kept in the authored location.
    rect(INK,26,39,4,4);rect(CREAM,27,39,2,3);rect(CREAM,26,40,4,2);rect(INK,27,40);rect(INK,29,40);
  } else if(spec.clothing==="uniform") {
    rect(clothDeep,19,35,2,13);rect(clothLight,13,35,5,1);rect(clothLight,22,35,5,1);
    rect(clothDeep,8,37,5,1);rect(clothDeep,27,37,5,1);
    rect("#c59f68",10,39,3,3);rect("#ffe7a3",10,39,2,1);rect(INK,28,40,3,1);
    rect(CREAM,20,39);rect(CREAM,20,43);
  } else if(spec.clothing==="suit") {
    rect(CREAM,16,34,8,8);rect("#8a455f",19,36,2,7);
    for(let y=35;y<42;y++) {rect(clothLight,13+Math.floor((y-35)/2),y,2);rect(clothShadow,25-Math.floor((y-35)/2),y,2);}
    rect(clothLight,26,42,4,1);rect(clothDeep,20,45);
  } else if(spec.clothing==="hoodie") {
    rect(clothDeep,12,34,16,2);rect(clothLight,12,35,4,2);rect(clothShadow,24,35,4,2);
    rect(CREAM,17,37,1,6);rect(CREAM,22,37,1,6);rect(INK,17,42);rect(INK,22,42);
    rect(clothShadow,14,45,12,1);rect(clothLight,15,44,10,1);
  } else {
    rect(mix(cloth,CREAM,.55),17,35,6,13);rect(clothDeep,16,35,1,13);rect(clothShadow,23,35,1,13);
    rect(CREAM,24,39);rect(CREAM,24,43);rect(clothLight,9,43,4,1);
  }

  // Hair behind the jaw. Broken one-pixel corners preserve the soft outline.
  const hairMass=(left:number,right:number,top:number,bottom:number)=>{
    for(let y=top;y<=bottom;y++) {
      const corner=y===top||y===bottom?2:y===top+1||y===bottom-1?1:0;
      row(INK,y,left+corner,right-corner);
      if(right-left-corner*2>2) row(hair,y,left+corner+1,right-corner-1);
      if(y>top+2&&y<bottom-2) rect(hairShadow,right-corner-3,y,2);
    }
  };
  if(spec.hairStyle==="long") hairMass(7,32,5,40);
  if(spec.hairStyle==="bob") hairMass(7,32,5,30);
  if(spec.hairStyle==="curly") {
    hairMass(7,32,5,25);
    for(let x=9;x<=29;x+=4) {rect(hairMid,x,5,3,2);rect(hairLight,x,5,1);}
    rect(INK,6,11,2,5);rect(INK,32,10,2,6);
  }
  if(spec.hairStyle==="ponytailBangs") {
    hairMass(8,31,5,22);hairMass(30,35,11,29);rect(hairLight,31,13,1,8);rect("#f7c6d0",31,11,3,2);
  }

  // Ears have their own outline and warm inner plane.
  rect(skinDeep,8,19,3,6);rect(skin,8,19,2,4);rect(skinLight,8,19);
  rect(skinDeep,29,19,3,6);rect(skinShadow,30,20,1,3);
  // Preserve the authored face contour and fixed feature coordinates.
  widths.forEach((half,i)=>{
    const y=10+i,l=20-half,r=19+half;
    row(skinDeep,y,l-1,r+1);row(skin,y,l,r);
    if(i>2&&i<18) {rect(skinLight,l+1,y,2);rect(skinShadow,r-2,y,3);}
    if(i>=18) {rect(skinShadow,r-2,y,3);if(i>21)row(skinShadow,y,l,r);}
  });
  rect(skinLight,15,13,6,2);rect(skinLight,14,24,2,2);rect(skinLight,21,24,2,1);

  // Directional hair planes, individual edge tufts, and a fixed part.
  const cap=(l:number,r:number,top:number,bottom:number)=>{
    for(let y=top;y<=bottom;y++) {
      const trim=y===top?3:y===top+1?1:0;
      row(INK,y,l+trim,r-trim);row(hair,y,l+trim+1,r-trim-1);
      if(y<top+4) row(hairMid,y,l+trim+3,Math.min(r-trim-3,22));
    }
  };
  if(spec.hairStyle==="long"||spec.hairStyle==="bob") {
    cap(8,31,5,11);
    rect(hairLight,12,7,7,1);rect(hairLight,11,8,3,2);
    rect(hairShadow,22,8,1,5);rect(hair,19,11,12,2);rect(hair,24,13,7,2);rect(hairShadow,29,14,2,4);
    const end=spec.hairStyle==="long"?37:27;
    rect(hair,8,11,3,end-10);rect(hairLight,9,13,1,end-16);rect(hairShadow,29,16,2,end-15);
    rect(hairMid,30,22,1,Math.max(1,end-24));rect(INK,8,end+1,2,1);rect(INK,29,end+1,2,1);
  } else if(spec.hairStyle==="ponytailBangs") {
    cap(8,31,5,12);rect(hairLight,11,7,10,1);rect(hairLight,10,8,2,3);
    for(let x=10;x<=28;x++) {
      const length=4+(Math.floor(x/3)%2);rect(hair,x,12,1,length);rect(hairShadow,x,12+length-1);
    }
    rect(skin,19,16,2,2);rect(hairLight,13,12,1,2);
  } else if(spec.hairStyle==="short") {
    cap(9,30,5,12);rect(hairLight,12,7,8,1);rect(hairMid,11,8,4,1);
    rect(hairShadow,23,8,7,3);rect(hair,10,12,2,7);rect(hairShadow,28,12,2,7);
    rect(hair,14,11,4,2);rect(hairMid,14,11,2,1);
  } else if(spec.hairStyle==="slick") {
    cap(10,29,5,11);
    for(let x=13;x<=23;x+=3) {rect(hairLight,x,7,2,1);rect(hairMid,x-1,8,2,2);}
    rect(hairShadow,25,9,4,3);rect(hair,10,10,2,7);rect(hairShadow,28,10,2,7);
  } else if(spec.hairStyle==="curly") {
    for(let x=9;x<=28;x+=4) {
      rect(INK,x,7,4,4);rect(hair,x,7,3,3);rect(hairLight,x,7,2,1);rect(hairShadow,x+2,9);
    }
    rect(hair,8,11,4,10);rect(hairMid,9,13,1,3);rect(hair,28,11,4,10);
    rect(hairShadow,30,14,2,7);rect(hairMid,29,12);
  } else if(spec.hairStyle==="receding") {
    rect(hairShadow,9,13,3,10);rect(hair,9,13,2,8);rect(hairLight,9,14,1,4);
    rect(hairShadow,28,13,3,10);rect(hair,28,14,2,5);
    rect(hair,12,10,3,3);rect(hair,25,10,3,3);rect(hairLight,12,10,2,1);
    rect(skinLight,16,11,7,1);
  } else {
    rect(skinLight,16,11,8,1);rect(skinLight,14,12,2,2);
  }

  // Brows do not float over bangs; the bangs remain a genuine silhouette change.
  const brow=(x:number)=>{
    if(spec.brows==="arched") {rect(spec.browColor,x,17);rect(spec.browColor,x+1,16,3,1);rect(spec.browColor,x+4,17);}
    else rect(spec.browColor,x,spec.brows==="thick"?16:17,5,spec.brows==="thick"?2:1);
  };
  if(spec.hairStyle!=="ponytailBangs") {brow(13);brow(23);}
  const eyeH=spec.eyes==="round"?3:2;
  rect(INK,14,20,3,eyeH);rect(INK,23,20,3,eyeH);
  if(spec.eyeHighlight) {rect(CREAM,15,20,1,1,true);rect(CREAM,24,20,1,1,true);}
  rect(skinShadow,14,20+eyeH,3,1);rect(skinShadow,23,20+eyeH,3,1);
  if(spec.glasses) {
    for(const x of [12,21]) {
      rect(INK,x,18,7,1);rect(INK,x,23,7,1);rect(INK,x,19,1,4);rect(INK,x+6,19,1,4);
      rect(mix(INK,CREAM,.55),x+1,18,2,1);
    }
    rect(INK,19,20,2,1);rect(INK,10,20,2,1);rect(INK,28,20,2,1);
  }
  if(spec.older) {
    rect(skinShadow,12,22);rect(skinShadow,27,22);
    rect(skinShadow,16,13,7,1);rect(skinLight,17,14,5,1);
    rect(skinShadow,14,25,1,3);rect(skinShadow,25,25,1,3);
  }
  rect(skinShadow,20,23,1,3);rect(skinDeep,19,25,1,1);rect(skinLight,19,23,1,2);
  if(spec.mustache) {
    rect(mix(spec.mustache,INK,.22),15,26,10,2);rect(spec.mustache,15,26,4,1);rect(spec.mustache,21,26,4,1);
    rect(skinShadow,19,26,2,1);rect(mix(spec.mustache,CREAM,.25),16,26,2,1);
  }
  const lip=mix(skin,"#703c53",.60);
  if(spec.mouth==="smile") {rect(lip,17,29,6,1);rect(lip,16,28);rect(lip,23,28);rect(skinLight,18,30,4,1);}
  else if(spec.mouth==="flat") rect(lip,17,29,6,1);
  else rect(lip,18,29,4,1);
  if(spec.earrings) {rect(INK,8,24,2,3);rect(spec.earrings,8,24,1,2,true);rect(INK,30,24,2,3);rect(spec.earrings,30,24,1,2,true);}
  if(spec.scar) for(const [x,y]of SCAR_PIXELS)rect(SCAR_COLOR,x,y,1,1,true);
}

/** Build a full native 48x48 sprite without requiring canvas or a DOM. */
export function portraitSprite(seed: string): PortraitSprite {
  const pixels: (string|null)[][]=Array.from({length:48},()=>Array(48).fill(null));
  const target: PixelTarget={fillStyle:INK,fillRect(x,y,w,h){
    for(let py=Math.max(0,Math.floor(y));py<Math.min(48,y+h);py++)
      for(let px=Math.max(0,Math.floor(x+4));px<Math.min(48,x+4+w);px++)pixels[py][px]=String(this.fillStyle);
  }};
  drawPortrait(target,portraitSpec(seed));
  const symbols="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!$%&*+/:;<=>?@[]^_{}~";
  const colors=[...new Set(pixels.flat().filter((c):c is string=>!!c))];
  if(colors.length>symbols.length)throw new Error("Portrait palette exceeds available symbols");
  const palette:Record<string,string|null>={".":null};colors.forEach((c,i)=>palette[symbols[i]]=c);
  const inverse=new Map(colors.map((c,i)=>[c,symbols[i]]));
  return {palette,rows:pixels.map(row=>row.map(c=>c?inverse.get(c):".").join(""))};
}

/** Existing aliases are preserved; callers never need an identity translation. */
export const PORTRAITS: Record<string,PortraitSprite> = Object.fromEntries(portraitSeeds.map(seed=>[seed,portraitSprite(seed)]));

/** Private source mapping; contact sheets must be routed to SPOILERS/. */
const MODELS = ["Wren","Tess","CallieAged","Callie","Marcus","MarcusAfter","Dunleavy","Kessler","Devan Roche","Owen Brandt","Priya Nand","Dr. Lena Okafor","Diane Castellano","Tomás Reyes","Eli Voss"];
export const PORTRAIT_ENTRIES = MODELS.map((seed,i)=>({id:`P${String(i+1).padStart(2,"0")}`,seed,sprite:PORTRAITS[seed]}));
/** Visual construction only. No cast names, identities or story relationships. */
export const MODEL_SHEETS = PORTRAIT_ENTRIES.map(({id,seed})=>{
  const s=portraitSpec(seed);
  return {
    id, face:s.face,skin:s.skin,hair:s.hair,hairStyle:s.hairStyle,brows:s.brows,eyes:s.eyes,
    clothing:s.clothing,clothingColor:s.clothingColor,
    signature:[s.glasses?"ink glasses":"",s.earrings?"butter earrings":"",s.mustache?"shaped mustache":"",s.older?"subtle age lines":"",s.scar?"fixed one-pixel brow curve":"",s.sketch?"muted print-paper treatment":""].filter(Boolean).join("; ")||"distinct hair contour and collar",
  };
});
