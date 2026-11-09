// Frame-interval percentile measurement, independent of the mean-FPS check.
import { _electron as electron } from '@playwright/test';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initialData, pickData } from '../../../src/engine/state/store';
import { chapterStartState } from '../../../src/engine/state/startAtChapter';
import { passBoot } from '../../../scripts/boot';
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile=await mkdtemp(join(tmpdir(),'afterword-v2-drag-'));
  await mkdir(join(profile,'saves'));
  await writeFile(join(profile,'saves/autosave.json'),JSON.stringify({version:1,savedAt:new Date().toISOString(),state:pickData(chapterStartState(2,initialData()))}));
  await writeFile(join(profile,'saves/settings.json'),JSON.stringify({bootSeen:true}));
  const app=await electron.launch({args:['.'],env:{...process.env,AFTERWORD_TEST_PROFILE:profile} as Record<string,string>});
  const page=await app.firstWindow();
  try {
    await page.getByRole('button',{name:'Continue assignment →',exact:true}).click();
    await passBoot(page); await page.locator('.taskbar').waitFor();
    for(let n=0;n<10&&await page.locator('.os-window').count();n++) {
      await page.locator('.os-window.active .window-controls button[title="Close"]').last().click();
      await page.waitForTimeout(200);
    }
    for(const name of ['My Files','Recycle Bin','Postbox','Relay','Snapshots','Waveline','Notes','Driftwood']) {
      await page.locator('.taskbar .start').click();
      await page.locator('.start-menu .start-grid').getByRole('button',{name,exact:true}).click();
      await page.waitForTimeout(400);
    }
    const windows=await page.locator('.os-window').count();
    const box=(await page.locator('.os-window.active .titlebar').boundingBox())!;
    const x=box.x+100,y=box.y+10;
    await page.evaluate(`(()=>{window.__auditFrames=[];window.__auditCounting=true;const tick=t=>{window.__auditFrames.push(t);if(window.__auditCounting)requestAnimationFrame(tick)};requestAnimationFrame(tick)})()`);
    await page.mouse.move(x,y); await page.mouse.down();
    const started=Date.now();let n=0;
    while(Date.now()-started<5000) { n++;await page.mouse.move(x+Math.sin(n/10)*160,y+100+Math.cos(n/13)*80); }
    await page.mouse.up();
    const times=await page.evaluate(`(()=>{window.__auditCounting=false;return window.__auditFrames})()`) as number[];
    const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
    const p95=intervals[Math.floor(intervals.length*.95)];
    const result={windows,samples:intervals.length,meanFps:(times.length-1)*1000/(times.at(-1)!-times[0]),frameP95Ms:p95,p95FrameRate:1000/p95,maxFrameMs:intervals.at(-1),passes55:1000/p95>=55};
    await writeFile('.scratch/session-v3/drag-metrics.json',JSON.stringify(result,null,2));
    console.log(JSON.stringify(result));
  }finally{await app.evaluate(({app})=>app.exit()).catch(()=>{});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
