import {evidence} from './evidence';
import {notes,browserPages,specialFiles,documents} from './library';
import {photos} from './photos';
import {ContentItem} from './types';
export const content:ContentItem[]=[...evidence,...notes,...browserPages,...specialFiles,...documents,...photos];
export const contentById=Object.fromEntries(content.map(c=>[c.id,c]));
export function visibleContent(app:string,chapter:number,flags:string[],mounted=false){return content.filter(item=>item.app===app&&item.chapter<=chapter&&(!item.requires||item.requires==='mounted'&&mounted)&&(!item.hidden||flags.includes('showHidden'))&&(item.id!=='E_AGEPROG'||flags.includes('showHidden'))&&(item.id!=='E_SESSION_NOTES'||flags.includes('sessionDecrypted'))&&(item.id!=='listener'||flags.includes('listenerAppeared')));}
