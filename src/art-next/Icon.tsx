import { icon } from "./icons";
export { appNames, fileIconName } from "./icons";

/** Drop-in for the current Icon export; 16/32 use separately finished native art. */
export function Icon({name,size=32}:{name:string;size?:number}) {
  const box = Math.max(16, Math.round(size));
  const native = box < 32 ? 16 : 32;
  const scale = Math.max(1, Math.floor(box / native));
  const inset = Math.floor((box - native * scale) / 2);
  const sprite = icon(name,native);
  return <svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}
    shapeRendering="crispEdges" aria-hidden="true" style={{imageRendering:"pixelated"}}>
    <g transform={`translate(${inset} ${inset}) scale(${scale})`}>
      {sprite.rows.flatMap((row,y)=>[...row].map((key,x)=>sprite.palette[key] ?
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={sprite.palette[key]!}/> : null))}
    </g>
  </svg>;
}
