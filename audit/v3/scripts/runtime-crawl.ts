// Independent chapter-start shell inventory. All captured UI is confidential.
import { _electron as electron, Page } from '@playwright/test';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initialData, pickData } from '../../../src/engine/state/store';
import { chapterStartState } from '../../../src/engine/state/startAtChapter';
import { passBoot } from '../../../scripts/boot';

const out = 'audit/screenshots/SPOILERS/session-v3/runtime';
async function closeAll(page: Page) {
  for (let n = 0; n < 15 && await page.locator('.os-window').count(); n++) {
    await page.locator('.os-window.active .window-controls button[title="Close"]').last().click();
    await page.waitForTimeout(180);
  }
}
async function snapshot(page: Page) {
  return page.evaluate(() => ({
    text: document.body.innerText,
    attributes: Array.from(document.querySelectorAll('[title], [aria-label], [placeholder], option')).map(e => ({tag: e.tagName, title: e.getAttribute('title'), label: e.getAttribute('aria-label'), placeholder: e.getAttribute('placeholder'), option: e.tagName === 'OPTION' ? e.textContent : null})),
  }));
}
async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  await mkdir(out, {recursive:true});
  const summary: unknown[] = [];
  for (let chapter = 0; chapter < 8; chapter++) {
    const profile = await mkdtemp(join(tmpdir(), 'afterword-v2-'));
    await mkdir(join(profile, 'saves'));
    await writeFile(join(profile, 'saves/autosave.json'), JSON.stringify({version:1, savedAt:new Date().toISOString(), state:pickData(chapterStartState(chapter, initialData()))}));
    await writeFile(join(profile, 'saves/settings.json'), JSON.stringify({bootSeen:true,reduceMotion:true,reduceFlashing:true,transcriptSpeed:'instant'}));
    const app = await electron.launch({args:['.'], env:{...process.env,AFTERWORD_TEST_PROFILE:profile} as Record<string,string>});
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on('pageerror', e=>errors.push(String(e)));
    const captures: unknown[] = [];
    const checks: unknown[] = [];
    try {
      await page.getByRole('button', {name:'Continue assignment →',exact:true}).click();
      await passBoot(page);
      await page.locator('.taskbar').waitFor();
      await page.waitForTimeout(700);
      captures.push({surface:'initial', ...await snapshot(page)});
      await closeAll(page);
      await page.locator('.taskbar .start').click();
      const programs = await page.locator('.start-menu .start-grid button').allInnerTexts();
      await page.keyboard.press('Escape');
      const tools = await page.locator('.executor .tools-grid button:not([disabled])').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label') ?? '').filter(Boolean));
      for (const [kind, name] of [...programs.map(n=>['program',n.trim()]),...tools.map(n=>['tool',n])]) {
        await closeAll(page);
        if (kind==='program') {
          await page.locator('.taskbar .start').click();
          await page.locator('.start-menu .start-grid').getByRole('button',{name,exact:true}).click();
        } else await page.locator('.executor .tools-grid').getByRole('button',{name,exact:true}).click();
        await page.waitForTimeout(350);
        captures.push({surface:name,...await snapshot(page)});
        if (chapter === 0 || chapter === 5) await page.screenshot({path:`${out}/ch${chapter}-${name.replace(/[^a-z0-9]/gi,'_')}.png`});
        if (name==='Relay' || name==='Chat') {
          const selector = name==='Relay' ? '.relay-message' : '.chat-bubble';
          checks.push({name:name+' items keyboard focus', ...await page.locator(selector).evaluateAll(es=>({count:es.length,focusable:es.filter(e=>(e as HTMLElement).tabIndex>=0).length}))});
        }
        // Read-only tabs expose additional UI strings. No actions, replies,
        // passwords, hints or deductions are used to create these states.
        const nav = page.locator('.os-window.active nav.tabs > button, .os-window.active .notebook-tabs > button');
        const tabCount = await nav.count();
        for (let t=0;t<tabCount;t++) {
          await nav.nth(t).click();
          captures.push({surface:name, tab:t,...await snapshot(page)});
        }
      }
      await writeFile(`${out}/ch${chapter}.json`,JSON.stringify({chapter,captures,checks,errors},null,2));
      summary.push({chapter,captures:captures.length,errors:errors.length,checks});
      console.log(`Chapter ${chapter}: ${captures.length} live surfaces captured; ${errors.length} renderer errors.`);
    } finally { await app.evaluate(({app})=>app.exit()).catch(()=>{}); }
  }
  await writeFile('.scratch/session-v3/runtime-counts.json',JSON.stringify(summary,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
