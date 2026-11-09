// Independent reproduction of content, keyboard and deletion gaps.
import { _electron as electron } from '@playwright/test';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initialData, pickData } from '../../../src/engine/state/store';
import { chapterStartState } from '../../../src/engine/state/startAtChapter';
import { deletedBatch } from '../../../src/content/recycle';
import { content, contentById, visibleContent } from '../../../src/content';
import { passBoot } from '../../../scripts/boot';

const out='audit/screenshots/SPOILERS/session-v3/remaining';
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  await mkdir(out,{recursive:true});
  const result: Record<string,unknown>={};
  for (const scenario of (process.argv.includes('--wipe-only') ? ['wipe'] : ['restored','wipe']) as ('restored'|'wipe')[]) {
    const s=chapterStartState(scenario==='restored'?5:7,initialData());
    if (scenario==='wipe') { s.mounted=true; s.wipeSeconds=60; }
    const profile=await mkdtemp(join(tmpdir(),'afterword-v2-repro-'));
    await mkdir(join(profile,'saves'));
    await writeFile(join(profile,'saves/autosave.json'),JSON.stringify({version:1,savedAt:new Date().toISOString(),state:pickData(s)}));
    await writeFile(join(profile,'saves/settings.json'),JSON.stringify({bootSeen:true,reduceMotion:true,reduceFlashing:true}));
    const app=await electron.launch({args:['.'],env:{...process.env,AFTERWORD_TEST_PROFILE:profile} as Record<string,string>});
    const page=await app.firstWindow();
    try {
      await page.getByRole('button',{name:'Continue assignment →',exact:true}).click();
      await passBoot(page);
      await page.locator('.taskbar').waitFor();
      for (let n=0;n<10 && await page.locator('.os-window').count();n++) {
        await page.locator('.os-window.active .window-controls button[title="Close"]').last().click();
        await page.waitForTimeout(150);
      }
      const open=async(name:string)=>{
        await page.locator('.taskbar .start').click();
        await page.locator('.start-menu .start-grid').getByRole('button',{name,exact:true}).click();
        await page.waitForTimeout(400);
      };
      if (scenario==='restored') {
        await open('My Files');
        const sample=deletedBatch.find(f=>f.name.endsWith('_cold_open.txt'))!;
        await page.getByRole('textbox',{name:'Folder address',exact:true}).fill(sample.folder);
        await page.getByRole('textbox',{name:'Folder address',exact:true}).press('Enter');
        await page.locator('.file-icon').filter({hasText:sample.name}).dblclick();
        await page.locator('.file-viewer .reader').waitFor();
        const readerText=await page.locator('.file-viewer .reader').textContent();
        result.restore={sample:sample.id,placeholder:!!await page.locator('.file-placeholder').count(),authoredBodyPresent:readerText?.includes(contentById[sample.contentRef].body),text:readerText};
        await page.screenshot({path:`${out}/restored-file.png`});
        await open('Relay');
        result.keyboard=await page.locator('.relay-message').evaluateAll(es=>({count:es.length,focusable:es.filter(e=>(e as HTMLElement).tabIndex>=0).length}));
        await page.screenshot({path:`${out}/keyboard-message-surface.png`});
      } else {
        await open('Waveline');
        const count=await page.locator('.os-window.active .audio-sidebar > button').count();
        result.wipe={actualAudioRows:count,fullAudioRows:visibleContent('Waveline',7,s.flags).length+1,expectedAt60:visibleContent('Waveline',7,s.flags,true,60).length+1,contentItems:content.length};
        await page.screenshot({path:`${out}/wipe-audio-list.png`});
      }
    } finally { await app.evaluate(({app})=>app.exit()).catch(()=>{}); }
  }
  await writeFile(`${out}/${process.argv.includes('--wipe-only')?'wipe-results':'results'}.json`,JSON.stringify(result,null,2));
  console.log('PASS independent reproductions captured privately.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
