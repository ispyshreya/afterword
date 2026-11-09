// Independent negative checks of the remaining risks; no game files mutated.
import { readFile, writeFile } from 'node:fs/promises';
import { initialData, useGame } from '../../../src/engine/state/store';
import { chapterStartState } from '../../../src/engine/state/startAtChapter';
import { content, mountedDriveFiles } from '../../../src/content';
import { canon } from '../../../src/content/canon';
import { fsView } from '../../../src/content/filesystem';
import { viewOf } from '../../../src/content/visibility';
import { deletedBatch } from '../../../src/content/recycle';

async function main() {
  const leakChecks: unknown[] = [];
  for (let chapter=0;chapter<8;chapter++) {
    const raw=await readFile(`audit/screenshots/SPOILERS/session-v3/content/ch${chapter}-start.json`,'utf8');
    const dump=JSON.parse(raw);
    const hiddenDriveNames=mountedDriveFiles(true).filter(f=>raw.includes(f.title)).map(f=>f.id);
    const earlyIdentity=chapter<6 && raw.includes(canon.names.dunleavy);
    const markupFailures=dump.evidenceMarkup.filter((x:{identical:boolean})=>!x.identical).length;
    leakChecks.push({chapter,hiddenDriveNames,earlyIdentity,markupFailures});
  }
  // A tool unlock is required to save immediately. Spy on the actual IPC
  // adapter, use the real action executor, and compare with explicit saving.
  const writes: string[]=[];
  (globalThis as any).window={afterword:{save:async(key:string)=>{writes.push(key);return true;}}};
  useGame.setState({...initialData(),started:true,chapter:2,toolsUnlocked:[]});
  useGame.getState().perform([{unlockTool:'Metadata Inspector'}]);
  await new Promise(r=>setTimeout(r,100));
  const writesOnUnlock=writes.length;
  await useGame.getState().save('autosave');
  const writesAfterExplicit=writes.length;
  delete (globalThis as any).window;

  const state=chapterStartState(5,initialData());
  const files=fsView(viewOf(state)).files;
  const fileNames=new Set(files.map(f=>f.name));
  const spec=await readFile('BUILD_SPEC.md','utf8');
  const researchName=spec.match(/research\\\s+([A-Za-z_]+\.pdf)/)?.[1];
  const result={leakChecks,toolSave:{toolGranted:useGame.getState().toolsUnlocked.includes('Metadata Inspector'),writesOnUnlock,writesAfterExplicit},manifest:{total:deletedBatch.length,withContent:deletedBatch.filter(f=>f.contentRef).length,withoutContent:deletedBatch.filter(f=>!f.contentRef).length},filesystem:{files:files.length,authored:files.filter(f=>f.contentRef).length},counts:Object.fromEntries([...new Set(content.map(i=>i.app))].map(app=>[app,{total:content.filter(i=>i.app===app).length,ordinary:content.filter(i=>i.app===app&&!i.evidenceId).length}])),ordinaryMedia:content.filter(i=>/\.mp4$/.test(i.title)).map(i=>({id:i.id,kind:i.kind??null}))};
  await writeFile('audit/screenshots/SPOILERS/session-v3/independent-checks.json',JSON.stringify(result,null,2));
  await writeFile('audit/screenshots/SPOILERS/session-v3/canonical-path-check.json',JSON.stringify({chapter:5,specName:researchName,found:researchName?fileNames.has(researchName):null},null,2));
  console.log(JSON.stringify({leakCheckFailures:leakChecks.filter((x:any)=>x.hiddenDriveNames.length||x.earlyIdentity||x.markupFailures).length,toolSave:result.toolSave,manifest:result.manifest}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
