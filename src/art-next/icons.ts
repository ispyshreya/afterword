import { TOKENS, ramp, type Sprite } from "./core";

/** Authored native icon grids. No canvas, DOM, fonts, or image imports. */
const colors = TOKENS;
const shade = (c: string) => ramp(c)[0];
const light = (c: string) => ramp(c)[2];

/** Geometry is composed at 16px; 32px has its own material pass, not a resized bitmap. */
class Ink {
  cells: (string | null)[][];
  constructor(public size: 16 | 32) { this.cells = Array.from({length:size}, () => Array<string | null>(size).fill(null)); }
  dot(x: number, y: number, c: string | null) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && x < this.size && y >= 0 && y < this.size) this.cells[y][x] = c;
  }
  r(x: number, y: number, w: number, h: number, c: string | null) {
    const s = this.size / 16;
    for (let yy = Math.round(y*s); yy < Math.round((y+h)*s); yy++)
      for (let xx = Math.round(x*s); xx < Math.round((x+w)*s); xx++) this.dot(xx, yy, c);
  }
  l(x: number, y: number, xx: number, yy: number, c: string) {
    const s = this.size/16;
    x=Math.round(x*s); y=Math.round(y*s); xx=Math.round(xx*s); yy=Math.round(yy*s);
    const dx=Math.abs(xx-x), sx=x<xx?1:-1, dy=-Math.abs(yy-y), sy=y<yy?1:-1;
    let e=dx+dy;
    for (;;) { this.dot(x,y,c); if(x===xx&&y===yy)break; const e2=e*2; if(e2>=dy){e+=dy;x+=sx;} if(e2<=dx){e+=dx;y+=sy;} }
  }
  p(points: number[][], c: string) {
    const pts=points.map(([x,y])=>[x*this.size/16,y*this.size/16]);
    for(let y=0;y<this.size;y++) for(let x=0;x<this.size;x++) {
      let inside=false;
      for(let i=0,j=pts.length-1;i<pts.length;j=i++) {
        const [xi,yi]=pts[i], [xj,yj]=pts[j];
        if((yi>y+.5)!==(yj>y+.5)&&(x+.5<(xj-xi)*(y+.5-yi)/(yj-yi)+xi))inside=!inside;
      }
      if(inside)this.dot(x,y,c);
    }
  }
  e(cx: number, cy: number, rx: number, ry: number, c: string) {
    const s=this.size/16;
    for(let y=0;y<this.size;y++)for(let x=0;x<this.size;x++)
      if(((x+.5-cx*s)/(rx*s))**2+((y+.5-cy*s)/(ry*s))**2<=1)this.dot(x,y,c);
  }
  box(x:number,y:number,w:number,h:number,c:string) {
    this.r(x,y,w,h,colors.ink);this.r(x+1,y+1,w-2,h-2,c);
    this.r(x+1,y+1,w-2,1,light(c));this.r(x+w-2,y+2,1,h-3,shade(c));
    this.r(x+2,y+h-2,w-3,1,shade(c));
    if(this.size===32){
      this.l(x+1,y+1,x+w-2,y+1,colors.cream);
      this.l(x+1,y+1,x+1,y+h-2,light(c));
    }
  }
  finish(): Sprite {
    const palette: Record<string,string|null>={".":null};
    const lookup=new Map<string,string>();
    const alphabet="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&()*+,-/:;<=>?@[]^_{|}~";
    const rows=this.cells.map(row=>row.map(c=>{
      if(!c)return ".";
      if(!lookup.has(c)){const key=alphabet[lookup.size];if(!key)throw new Error("Icon palette exhausted");lookup.set(c,key);palette[key]=c;}
      return lookup.get(c)!;
    }).join(""));
    return {palette,rows};
  }
}
const C=colors;

function paper(g: Ink, tint=C.cream) {
  g.p([[3,1],[10,1],[13,4],[13,15],[3,15]],C.ink);
  g.p([[4,2],[9,2],[12,5],[12,14],[4,14]],tint);
  g.r(11,5,1,9,shade(tint));g.r(9,2,1,4,C.ink);g.r(9,5,3,1,C.ink);
  g.p([[10,3],[11,4],[10,4]],light(tint));
}
function heart(g: Ink,x:number,y:number,c:string) {
  g.p([[x,y+1],[x+1,y],[x+3,y],[x+4,y+1],[x+5,y],[x+7,y],[x+8,y+1],[x+8,y+4],[x+4,y+8],[x,y+4]],C.ink);
  g.p([[x+1,y+1],[x+3,y+1],[x+4,y+2],[x+5,y+1],[x+7,y+1],[x+7,y+4],[x+4,y+7],[x+1,y+4]],c);
  g.r(x+1,y+1,2,1,light(c));g.l(x+6,y+4,x+4,y+6,shade(c));
}
function lock(g: Ink,x:number,y:number) {
  g.e(x+3,y+3,3,3,C.ink);g.e(x+3,y+3,2,2,C.sky);g.r(x,y+3,6,5,C.ink);
  g.r(x+1,y+4,4,3,C.butter);g.r(x+1,y+4,3,1,light(C.butter));
  g.r(x+3,y+5,1,2,C.ink);
}
function picture(g: Ink,x=1,y=2,w=14,h=12) {
  g.box(x,y,w,h,C.cream);g.r(x+2,y+2,w-4,h-5,C.sky);
  g.r(x+w-5,y+3,2,2,C.butter);
  g.p([[x+2,y+h-4],[x+5,y+4],[x+9,y+h-4]],shade(C.mint));
  g.p([[x+5,y+h-4],[x+9,y+5],[x+w-2,y+h-4]],C.mint);
}
function ghost(g:Ink, closed=false) {
  g.p([[3,5],[4,3],[6,2],[9,2],[11,4],[12,11],[10,14],[8,12],[6,14],[4,12],[2,14],[2,6]],C.ink);
  g.p([[4,5],[5,4],[6,3],[9,3],[10,4],[11,11],[10,12],[8,11],[6,12],[4,11],[3,12],[3,6]],C.cream);
  g.r(10,5,1,6,C.lilac);
  // Eyes: open, or shut as two short lines.
  if (closed) { g.r(4,7,2,1,C.ink); g.r(8,7,2,1,C.ink); }
  else { g.r(5,6,1,2,C.ink); g.r(8,6,1,2,C.ink); }
  g.r(4,8,2,1,C.blush);g.r(8,8,2,1,C.blush);g.r(6,9,2,1,C.ink);
  g.box(11,9,4,5,C.butter);g.r(12,7,2,2,C.ink);g.r(12,10,1,2,C.cream);
}

function draw(name:string,size:16|32):Sprite {
  const g=new Ink(size), R=g.r.bind(g), L=g.l.bind(g), P=g.p.bind(g), E=g.e.bind(g);
  switch(name) {
    case "My Files": case "Folder Open": {
      P([[1,4],[2,2],[6,2],[8,4],[14,4],[14,13],[2,14],[1,13]],C.ink);
      R(2,3,4,2,C.butter);R(2,5,11,7,shade(C.butter));
      R(3,4,9,3,C.cream);R(4,5,7,1,C.sky);
      P([[1,7],[5,6],[15,6],[13,14],[1,14]],C.ink);
      P([[2,8],[5,7],[14,7],[12,13],[2,13]],C.butter);
      L(3,8,12,8,light(C.butter));L(12,10,11,12,shade(C.butter));
      break;
    }
    case "Folder Closed": case "Hidden Folder": {
      P([[1,4],[2,2],[6,2],[8,4],[14,4],[15,5],[15,13],[14,14],[2,14],[1,13]],C.ink);
      R(2,3,4,2,C.butter);R(2,5,12,8,C.butter);
      L(3,5,13,5,light(C.butter));R(13,6,1,7,shade(C.butter));R(3,12,10,1,shade(C.butter));
      if(name==="Hidden Folder") {
        // The concealed state is patterned rather than faded: every mark retains contrast.
        [3,5,7,9,11].forEach(x=>{R(x,7,1,1,C.plum);R(x,11,1,1,C.plum);});
        R(3,9,1,1,C.plum);R(11,9,1,1,C.plum);
      }
      break;
    }
    case "Recycle Bin": case "Recycle Bin Empty": case "Recycle Bin Full": {
      if(name==="Recycle Bin Full") {
        P([[4,5],[3,1],[7,2],[8,6]],C.ink);P([[4,4],[4,2],[6,3],[7,5]],C.cream);
        P([[8,5],[9,1],[13,3],[11,7]],C.ink);P([[9,5],[10,2],[12,3],[11,6]],C.blush);
      }
      R(6,2,4,1,C.ink);R(5,3,6,1,C.mint);R(3,4,10,2,C.ink);R(4,4,8,1,light(C.mint));
      P([[4,6],[12,6],[11,14],[5,14]],C.ink);P([[5,6],[11,6],[10,13],[6,13]],C.mint);
      L(6,7,6,11,light(C.mint));L(8,7,8,12,shade(C.mint));L(10,7,10,11,shade(C.mint));
      break;
    }
    case "Postbox": {
      g.box(1,3,14,11,C.cream);P([[2,4],[14,4],[8,9]],C.sky);
      L(2,5,7,9,C.ink);L(13,5,9,9,C.ink);L(2,12,5,9,shade(C.cream));L(13,12,10,9,shade(C.cream));
      P([[6,8],[7,7],[8,8],[9,7],[10,8],[10,10],[8,12],[6,10]],C.hotpink);
      R(7,8,1,1,C.cream);break;
    }
    case "Relay": {
      g.box(4,5,11,8,C.lilac);P([[9,12],[13,15],[13,12]],C.ink);
      g.box(1,1,12,9,C.mint);P([[3,9],[3,13],[7,9]],C.ink);P([[4,9],[4,11],[6,9]],C.mint);
      [4,7,10].forEach(x=>R(x,5,1,1,C.plum));break;
    }
    case "Snapshots": picture(g);R(4,12,4,1,shade(C.cream));break;
    case "Image File": paper(g);g.box(5,7,6,5,C.sky);P([[6,11],[8,8],[10,11]],C.mint);R(9,8,1,1,C.butter);break;
    case "Waveline": {
      E(8,7,6,6,C.ink);E(8,7,4,4,C.lilac);E(8,8,3,4,C.cream);R(4,8,8,7,null);
      g.box(1,7,4,7,C.lilac);g.box(11,7,4,7,C.lilac);
      L(6,10,7,10,C.plum);L(7,10,7,8,C.plum);L(7,8,8,12,C.plum);L(8,12,9,9,C.plum);L(9,9,10,9,C.plum);break;
    }
    case "Audio File": paper(g);R(8,7,1,5,C.plum);R(9,7,2,2,C.lilac);E(7,12,2,1,C.plum);break;
    case "Notes": {
      g.box(3,1,11,14,C.butter);R(3,1,2,14,C.peach);[3,6,9,12].forEach(y=>{R(1,y,4,1,C.ink);R(2,y,1,1,C.cream);});
      [5,8,11].forEach(y=>R(7,y,5,1,shade(C.butter)));R(7,12,3,1,shade(C.butter));break;
    }
    case "Notebook": {
      g.box(2,1,12,14,C.lilac);R(3,2,2,12,shade(C.lilac));L(5,2,5,13,C.ink);
      R(7,4,5,5,C.cream);R(8,5,3,1,C.plum);R(8,7,2,1,C.lilac);R(10,11,2,4,C.blush);
      R(1,4,3,1,C.ink);R(1,11,3,1,C.ink);break;
    }
    case "Driftwood": {
      L(8,1,8,11,C.ink);P([[7,2],[2,8],[7,8]],C.ink);P([[6,4],[4,7],[6,7]],C.cream);
      P([[9,3],[13,8],[9,8]],C.ink);P([[10,5],[11,7],[10,7]],C.blush);
      P([[1,10],[15,10],[12,14],[5,14]],C.ink);P([[3,11],[13,11],[11,13],[5,13]],C.lilac);
      L(3,15,6,15,C.sky);L(9,15,12,15,C.sky);break;
    }
    case "Hearth Home": {
      P([[1,7],[8,1],[15,7],[13,9],[12,8],[12,14],[4,14],[4,8],[3,9]],C.ink);
      P([[3,7],[8,3],[13,7]],C.blush);R(5,7,6,6,C.butter);R(5,7,5,1,light(C.butter));
      R(9,8,1,4,shade(C.butter));R(10,3,2,3,C.ink);R(10,3,1,2,C.peach);
      E(8,9,1,1,C.ink);R(8,10,1,2,C.ink);break;
    }
    case "Pulse": {
      heart(g,1,2,C.blush);heart(g,6,2,C.blush);
      P([[2,6],[14,6],[14,9],[8,15],[2,9]],C.ink);P([[3,6],[13,6],[13,9],[8,13],[3,9]],C.blush);
      L(2,8,5,8,C.ink);L(5,8,6,6,C.ink);L(6,6,8,11,C.ink);L(8,11,10,7,C.ink);L(10,7,11,8,C.ink);L(11,8,13,8,C.ink);break;
    }
    case "Corkboard": {
      g.box(1,2,14,12,C.peach);R(2,3,12,1,light(C.peach));
      L(4,5,11,10,C.hotpink);L(5,10,11,5,C.hotpink);
      R(3,4,4,4,C.cream);R(9,4,4,4,C.sky);R(5,9,5,3,C.butter);
      R(4,4,1,1,C.blood);R(10,4,1,1,C.blood);R(7,9,1,1,C.blood);break;
    }
    case "Calendar": {
      g.box(2,2,12,13,C.cream);R(3,3,10,3,C.blush);R(3,6,10,1,C.ink);
      [4,10].forEach(x=>{R(x,0,2,4,C.ink);R(x,1,1,2,C.lilac);});
      [8,11].forEach(y=>[4,7,10].forEach(x=>R(x,y,2,2,C.lilac)));R(7,8,2,2,C.hotpink);break;
    }
    case "MedDrop": {
      P([[4,8],[1,6],[0,8],[2,11],[5,12]],C.ink);P([[4,9],[1,8],[2,10],[4,11]],C.cream);
      P([[11,8],[14,6],[16,8],[14,11],[11,12]],C.ink);P([[12,9],[14,8],[14,10],[12,11]],C.cream);
      g.box(5,1,6,4,C.lilac);g.box(4,5,8,10,C.cream);R(5,8,6,4,C.blush);R(7,8,2,4,C.hotpink);R(6,9,4,2,C.hotpink);break;
    }
    case "Lockbox": {
      E(8,6,4,5,C.ink);E(8,6,2,3,C.sky);R(5,7,6,4,null);g.box(3,7,10,8,C.butter);
      E(8,10,1,1,C.ink);R(8,11,1,2,C.ink);break;
    }
    case "Tally": case "Sheet": case "Spreadsheet": {
      g.box(2,1,12,14,C.cream);R(3,2,10,3,C.mint);R(3,5,10,1,C.ink);
      [6,10].forEach(x=>L(x,6,x,13,shade(C.mint)));[9,12].forEach(y=>L(3,y,12,y,shade(C.mint)));
      R(4,7,1,1,C.mint);R(7,10,2,1,C.mint);R(11,7,1,1,C.plum);break;
    }
    case "Reel": case "Video File": {
      g.box(1,2,14,12,C.lilac);R(2,3,12,2,C.ink);R(2,11,12,2,C.ink);
      [3,7,11].forEach(x=>{R(x,3,2,1,C.cream);R(x,12,2,1,C.cream);});
      P([[6,6],[11,8],[6,11]],C.ink);P([[7,7],[9,8],[7,9]],C.cream);break;
    }
    case "Settings": {
      P([[6,1],[10,1],[10,3],[12,4],[14,3],[16,6],[14,8],[15,10],[13,13],[11,12],[10,14],[6,14],[5,12],[3,13],[1,10],[2,8],[0,6],[2,3],[4,4],[6,3]],C.ink);
      E(8,8,5,5,C.lilac);E(8,8,4,4,light(C.lilac));E(8,8,3,3,C.ink);E(8,8,2,2,C.sky);R(7,7,1,1,C.cream);break;
    }
    case "TIDEPOOL": {
      P([[2,5],[4,2],[7,1],[9,1],[12,2],[14,5],[15,9],[12,12],[4,12],[1,9]],C.ink);
      P([[3,5],[5,3],[7,2],[9,2],[11,3],[13,5],[14,8],[11,11],[5,11],[2,8]],C.lilac);
      L(5,4,7,9,shade(C.lilac));L(8,3,8,9,shade(C.lilac));L(11,4,9,9,shade(C.lilac));
      L(3,6,6,9,light(C.lilac));L(12,6,10,9,light(C.lilac));lock(g,8,7);break;
    }
    case "Text File": case "Document": case "File": case "READ_ME_LISTENER.txt": paper(g);[7,9,11].forEach(y=>R(5,y,y===11?4:6,1,shade(C.sky)));break;
    case "Metadata Inspector": case "Properties": {
      paper(g);E(10,10,4,4,C.ink);E(10,10,3,3,C.sky);R(10,8,1,1,C.ink);R(10,10,1,2,C.ink);break;
    }
    case "Recovery": {
      g.box(3,6,10,9,C.mint);L(5,9,10,9,C.plum);L(5,11,9,11,C.plum);
      L(3,5,3,2,C.ink);L(3,2,11,2,C.ink);L(11,2,13,4,C.ink);L(3,3,11,3,C.mint);
      P([[0,4],[6,4],[3,7]],C.ink);P([[2,5],[4,5],[3,6]],C.mint);break;
    }
    case "Processes": case "Process & Log Viewer": {
      g.box(1,2,14,10,C.lilac);R(3,4,10,6,C.ink);L(4,8,6,8,C.mint);L(6,8,7,5,C.mint);L(7,5,9,9,C.mint);L(9,9,10,7,C.mint);L(10,7,12,7,C.mint);
      R(7,12,2,2,C.ink);R(4,14,8,1,C.ink);break;
    }
    case "Show Hidden": {
      P([[0,8],[4,4],[8,3],[12,4],[16,8],[12,12],[8,13],[4,12]],C.ink);
      P([[2,8],[5,5],[8,4],[11,5],[14,8],[11,11],[8,12],[5,11]],C.cream);
      E(8,8,3,3,C.lilac);E(8,8,1.5,2,C.ink);R(7,6,1,1,C.cream);break;
    }
    case "Catalog": {
      g.box(4,1,11,10,C.lilac);g.box(2,4,11,10,C.mint);g.box(1,7,11,8,C.cream);
      R(3,9,3,4,C.sky);R(7,9,3,1,C.plum);R(7,11,2,1,shade(C.cream));break;
    }
    case "Tag": {
      P([[1,2],[8,2],[15,9],[9,15],[1,7]],C.ink);P([[2,3],[7,3],[13,9],[9,13],[2,7]],C.blush);
      E(4,5,1.2,1.2,C.ink);L(7,7,11,11,shade(C.blush));L(4,4,1,1,C.plum);break;
    }
    case "Close Account": {
      g.box(1,1,12,13,C.cream);E(7,5,2,2,C.lilac);P([[3,11],[4,8],[9,8],[11,11]],C.lilac);
      E(12,12,3.5,3.5,C.ink);E(12,12,2.5,2.5,C.blush);R(10,12,4,1,C.ink);break;
    }
    case "Incident Report": {
      g.box(2,2,12,13,C.lilac);g.box(3,4,10,10,C.cream);g.box(5,1,6,4,C.peach);
      R(5,7,6,1,shade(C.sky));R(5,9,6,1,shade(C.sky));R(5,11,4,1,shade(C.sky));break;
    }
    case "Console Settings": {
      g.box(1,2,14,12,C.cream);[5,8,11].forEach((y,i)=>{R(3,y,10,1,C.plum);g.box(i===1?9:4,y-1,3,3,i===1?C.mint:C.lilac);});break;
    }
    case "This Device": {
      g.box(2,1,12,10,C.lilac);R(4,3,8,6,C.sky);P([[2,11],[14,11],[16,14],[0,14]],C.ink);R(3,12,10,1,C.cream);R(6,14,4,1,C.plum);R(5,4,2,1,C.cream);break;
    }
    case "Case File": {
      g.box(1,3,14,12,C.butter);R(2,1,6,3,C.ink);R(3,2,4,2,C.butter);R(3,6,5,6,C.cream);
      E(5.5,8,1.5,1.5,C.lilac);R(4,10,3,1,C.lilac);R(10,6,3,1,shade(C.butter));R(10,9,3,1,shade(C.butter));R(10,12,2,1,shade(C.butter));break;
    }
    case "Chat": {
      g.box(1,2,14,10,C.sky);P([[4,11],[4,15],[8,11]],C.ink);P([[5,11],[5,13],[7,11]],C.sky);
      R(4,5,7,1,C.plum);R(4,8,5,1,C.plum);break;
    }
    case "Decryptor": {
      E(5,5,4,4,C.ink);E(5,5,3,3,C.butter);E(5,5,1,1,C.ink);P([[7,7],[9,7],[15,13],[13,15],[11,13],[11,11],[9,11]],C.ink);
      L(8,8,13,13,C.butter);R(12,11,1,1,C.cream);break;
    }
    case "Search": {
      E(6,6,5,5,C.ink);E(6,6,4,4,C.sky);L(3,5,5,3,C.cream);P([[9,9],[11,9],[16,14],[14,16],[9,11]],C.ink);L(10,10,14,14,C.lilac);break;
    }
    case "PDF": paper(g);R(5,7,6,4,C.blush);L(6,9,9,8,C.blood);L(7,10,9,7,C.blood);R(5,12,5,1,shade(C.cream));break;
    case "Drive": g.box(1,4,14,10,C.lilac);R(2,5,12,4,light(C.lilac));L(2,9,13,9,C.ink);R(3,11,6,1,C.plum);R(12,11,1,1,C.mint);break;
    case "Program": g.box(1,2,14,12,C.cream);R(2,3,12,3,C.lilac);R(11,4,2,1,C.ink);R(3,8,2,2,C.mint);R(7,8,5,1,shade(C.cream));R(7,10,3,1,shade(C.cream));break;
    case "Wifi": L(1,5,4,2,C.ink);L(4,2,11,2,C.ink);L(11,2,14,5,C.ink);L(3,7,5,5,C.plum);L(5,5,10,5,C.plum);L(10,5,12,7,C.plum);L(5,9,6,8,C.plum);L(6,8,9,8,C.plum);L(9,8,10,9,C.plum);E(8,12,1.5,1.5,C.ink);break;
    case "Volume": P([[1,6],[4,6],[8,2],[8,14],[4,10],[1,10]],C.ink);P([[2,7],[4,7],[7,4],[7,12],[4,9],[2,9]],C.lilac);L(10,5,11,6,C.plum);L(11,6,11,10,C.plum);L(11,10,10,11,C.plum);L(12,3,14,5,C.ink);L(14,5,14,11,C.ink);L(14,11,12,13,C.ink);break;
    case "Battery": g.box(1,4,13,8,C.cream);R(14,6,1,4,C.ink);R(3,6,7,4,C.mint);R(3,6,6,1,light(C.mint));R(4,9,6,1,shade(C.mint));break;
    case "Executor Console": case "Aftie": ghost(g);break;
    case "Aftie Asleep": ghost(g, true);break;
    default: throw new Error("Unknown art-next icon ID");
  }
  // A few single native pixels give the larger grid a clean specular/material finish.
  // The pass is edge-aware and never alters the transparent silhouette or encoded glyphs.
  if(size===32) {
    const original=g.cells.map(row=>row.slice());
    for(let y=2;y<size-2;y++)for(let x=2;x<size-2;x++) {
      const c=original[y][x];
      if(!c||c===C.ink||c===C.plum||c===C.blood||c===C.hotpink)continue;
      if(original[y-1][x]===C.ink&&original[y][x-1]!==C.ink&&original[y][x-1])g.dot(x,y,light(c));
      if(original[y+1][x]===C.ink&&original[y][x+1]!==C.ink&&original[y][x+1])g.dot(x,y,shade(c));
    }
  }
  return g.finish();
}

/** Existing names are preserved; explicit variants/aliases are additional opt-in IDs. */
export const ICON_IDS = [
  "My Files", "Recycle Bin", "Postbox", "Relay", "Snapshots", "Waveline", "Notes", "Driftwood",
  "Hearth Home", "Pulse", "Corkboard", "Calendar", "MedDrop", "Lockbox", "Tally", "Reel", "Notebook", "Settings", "TIDEPOOL",
  "Folder Open", "Drive", "Text File", "Audio File", "Image File", "PDF", "Sheet", "Program", "Wifi", "Volume", "Battery",
  "Recycle Bin Empty", "Recycle Bin Full", "Executor Console", "Aftie", "Document", "Video File", "Spreadsheet",
  "Chat", "Case File", "Processes", "Decryptor", "Catalog", "Close Account", "Tag", "Properties", "Incident Report", "This Device", "File",
  "Metadata Inspector", "Recovery", "Process & Log Viewer", "Show Hidden", "Console Settings", "Search", "READ_ME_LISTENER.txt",
  "Folder Closed", "Hidden Folder", "Pin",
] as const;
export const ICONS_16: Record<string,Sprite> = Object.fromEntries(ICON_IDS.map(name=>[name,draw(name === "Pin" ? "Tag" : name,16)]));
export const ICONS_32: Record<string,Sprite> = Object.fromEntries(ICON_IDS.map(name=>[name,draw(name === "Pin" ? "Tag" : name,32)]));
ICONS_16.Pin = ICONS_16.Tag;
ICONS_32.Pin = ICONS_32.Tag;
export const appNames = ICON_IDS.slice(0,19);
/** The tray ghost with its eyes shut: the laptop is not being watched. */
export const AFTIE_TRAY_ASLEEP: Sprite = draw("Aftie Asleep",16);
export function icon(name:string,size:16|32=32):Sprite {
  return (size===16?ICONS_16:ICONS_32)[name] ?? (size===16?ICONS_16:ICONS_32)["My Files"];
}
export function fileIconName(kind:string|undefined):string {
  return ({folder:"My Files",audio:"Audio File",image:"Image File",video:"Reel",pdf:"PDF",sheet:"Sheet",encrypted:"TIDEPOOL",app:"Program",drive:"Drive"} as Record<string,string>)[kind??""]??"Text File";
}
