export type SaveShape={chapter:number;playtimeSeconds:number;flags:string[];evidence:string[];deductionsSolved:string[];endingsSeen:string[];[key:string]:unknown};
export function decodeSave(input:unknown):SaveShape{const value=typeof input==='string'?JSON.parse(input):input;const data=value?.state||value;if(!data||!Number.isInteger(data.chapter)||data.chapter<0||data.chapter>7||!Number.isFinite(data.playtimeSeconds)||data.playtimeSeconds<0||!['flags','evidence','deductionsSolved','endingsSeen'].every(key=>Array.isArray(data[key])&&data[key].every((v:unknown)=>typeof v==='string')))throw new Error('That save could not be read. Your previous autosave is still safe.');return data;}
const memory:Record<string,unknown>={};
export async function readSaves(){return typeof window!=='undefined'&&window.afterword?window.afterword.load():memory;}
export async function writeSave(key:string,value:unknown){if(typeof window!=='undefined'&&window.afterword)await window.afterword.save(JSON.stringify({key,value}));else memory[key]=JSON.parse(JSON.stringify(value));}

