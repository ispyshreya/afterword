// Independent live cached-clip check and corpus-wide speaker/silence audit.
// Captures contain story material and stay in the specified private folder.
import { _electron as electron } from '@playwright/test';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { content } from '../../../src/content';
import { videoProfile, transcriptVoices, speakerVoice, voiceAt, pageUrl } from '../../../src/content/media';
import { transcriptLines, speakerLabels, stageDirections } from '../../../src/engine/audio/transcript';
import { initialData, pickData } from '../../../src/engine/state/store';
import { chapterStartState } from '../../../src/engine/state/startAtChapter';
import { passBoot } from '../../../scripts/boot';
const out='audit/screenshots/SPOILERS/session-v3/media';
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE; await mkdir(out,{recursive:true});
  const voiceIssues:unknown[]=[];let labelChecks=0,silentChecks=0;
  for(const item of content) {
    const lines=transcriptLines(item.body),spans=transcriptVoices(lines,'');
    for(let i=0;i<lines.length;i++) {
      const quiet=stageDirections(lines[i]);
      for(const label of speakerLabels(lines[i])) {
        if(quiet.some(([a,b])=>label.at>=a&&label.at<b))continue;
        labelChecks++;
        if(voiceAt(spans[i],label.at)?.voice!==speakerVoice(label.name).voice)voiceIssues.push({id:item.id,line:i,type:'speaker'});
      }
      for(const [a,b] of quiet)for(let at=a;at<b;at++) {
        silentChecks++;
        if(voiceAt(spans[i],at)?.voice!=='')voiceIssues.push({id:item.id,line:i,type:'stage-direction'});
      }
    }
  }
  const clip=content.find(i=>i.app==='Driftwood'&&videoProfile(i)?.frames.some(f=>f.scene==='handover'))!;
  if(!clip)throw new Error('No comparison clip profile');
  const profile=await mkdtemp(join(tmpdir(),'afterword-v3-media-'));
  await mkdir(join(profile,'saves'));
  await writeFile(join(profile,'saves/autosave.json'),JSON.stringify({version:1,savedAt:new Date().toISOString(),state:pickData(chapterStartState(6,initialData()))}));
  await writeFile(join(profile,'saves/settings.json'),JSON.stringify({bootSeen:true,reduceMotion:true,reduceFlashing:true}));
  const app=await electron.launch({args:['.'],env:{...process.env,AFTERWORD_TEST_PROFILE:profile} as Record<string,string>});
  const page=await app.firstWindow();let live:unknown;
  try {
    await page.getByRole('button',{name:'Continue assignment →',exact:true}).click();await passBoot(page);await page.locator('.taskbar').waitFor();
    for(let n=0;n<10&&await page.locator('.os-window').count();n++) {await page.locator('.os-window.active .window-controls button[title="Close"]').last().click();await page.waitForTimeout(150);}
    await page.locator('.taskbar .start').click();await page.locator('.start-menu .start-grid').getByRole('button',{name:'Driftwood',exact:true}).click();
    const address=page.locator('.os-window.active form.app-toolbar input').first();
    await address.fill(pageUrl(clip));await address.press('Enter');
    await page.locator('.cached-video-poster').click();
    await page.locator(`.reel[data-video="${clip.id}"]`).waitFor();
    const slider=page.getByRole('slider',{name:'Video position',exact:true});
    await slider.fill('25');
    await page.waitForTimeout(400);
    await page.screenshot({path:`${out}/cached-clip-frame.png`});
    live={clip:clip.id,playedInReel:true,position:await slider.inputValue(),text:await page.locator('.os-window.active').innerText()};
  }finally{await app.evaluate(({app})=>app.exit()).catch(()=>{});}
  await writeFile(`${out}/results.json`,JSON.stringify({labelChecks,silentChecks,voiceIssues,live},null,2));
  console.log(JSON.stringify({labelChecks,silentChecks,voiceIssues:voiceIssues.length,cachedClipOpenedInReel:true}));
  if(voiceIssues.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
