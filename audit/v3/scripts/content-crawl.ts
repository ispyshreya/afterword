// Independent Session 12 v3 inventory. All captured player text stays private.
import { mkdir, writeFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { content } from '../../../src/content';
import { appItems, browsableApps, viewOf, canSetFlag } from '../../../src/content/visibility';
import { initialData, useGame } from '../../../src/engine/state/store';
import { chapterStartState } from '../../../src/engine/state/startAtChapter';
import { fsView } from '../../../src/content/filesystem';
import { nodeItem } from '../../../src/engine/os/openFile';
import { deletedBatch } from '../../../src/content/recycle';
import { revealedPeople } from '../../../src/content/people';
import { visibleCorkCards } from '../../../src/content/corkboard';
import { canon } from '../../../src/content/canon';
import { availableChoices } from '../../../src/content/chat';
import { playableVideo, historyVisits, systemLogEntries } from '../../../src/content/visibility';
import { videoProfile } from '../../../src/content/media';
import AppRouter, { EvidenceReader, preloadApps } from '../../../src/apps/AppRouter';

async function main() {
const out = 'audit/screenshots/SPOILERS/session-v3/content';
await mkdir(out, { recursive: true });
await preloadApps();
const totals: unknown[] = [];
for (let chapter = 0; chapter <= 7; chapter++) {
  for (const exploration of [false, true]) {
    const s = chapterStartState(chapter, initialData());
    // Exploration without solving this chapter: only flags obtainable with
    // currently available tools, never a mounted volume or future deduction.
    if (exploration) {
      for (const f of ['vaultUnlocked', 'recovered', 'threadTagged', 'showHidden', 'sessionDecrypted', 'listenerAppeared']) {
        if (canSetFlag(f, viewOf(s)) && !s.flags.includes(f)) s.flags.push(f);
      }
    }
    useGame.setState(s);
    Object.assign(useGame.getInitialState(), useGame.getState());
    const view = viewOf(useGame.getState());
    const listed = Object.fromEntries(browsableApps.map(app => [app, appItems(app, view)]));
    const files = fsView(view).files;
    const all = [...new Map([...Object.values(listed).flat(), ...files.map(nodeItem)].map(i => [i.id, i])).values()];
    const rendered = all.map(item => ({ id: item.id, html: renderToStaticMarkup(createElement(EvidenceReader, { item })) }));
    const surfaces = [...new Set([...browsableApps, 'Notebook', 'Incident Report', 'Lockbox', 'Reel', 'Corkboard', 'Settings'])]
      .filter(app => !['Processes', 'Incident Report'].includes(app) || view.tool(app === 'Processes' ? 'Process & Log Viewer' : app))
      .map(app => {
        try { return { app, html: renderToStaticMarkup(createElement(AppRouter, { app, id: '', open: () => {} })) }; }
        catch (error) { return { app, error: String(error) }; }
      });
    const names = Object.fromEntries(Object.entries(canon.names).map(([key, name]) => [key, all.filter(i => [i.title, i.body, ...Object.values(i.meta ?? {})].join('\n').includes(name)).map(i => i.id)]));
    const evidenceMarkup = all.filter(i => i.evidenceId).map(item => {
      const plain = { ...item }; delete plain.evidenceId;
      return { id: item.id, identical: renderToStaticMarkup(createElement(EvidenceReader, { item })) === renderToStaticMarkup(createElement(EvidenceReader, { item: plain })) };
    });
    const videos = content.filter(i=>videoProfile(i)).flatMap(i=>{
      const playable=playableVideo(i.id,view);
      return playable?[{id:i.id,heading:playable.video.heading,mark:playable.video.mark,body:playable.video.body}]:[];
    });
    const choices=availableChoices(s).map(({beat,choice})=>({beat:beat.id,id:choice.id,label:choice.label,reply:choice.reply}));
    const result = { chapter, exploration, flags: s.flags, listed, files, items: all, rendered, surfaces, people: revealedPeople(s), cork: visibleCorkCards(s), chat: s.chatLog, binManifest: deletedBatch, names, evidenceMarkup, videos, choices, history:historyVisits(view),systemLog:systemLogEntries(view) };
    await writeFile(`${out}/ch${chapter}-${exploration ? 'explored' : 'start'}.json`, JSON.stringify(result, null, 2));
    totals.push({ chapter, exploration, items: all.length, files: files.length, surfaces: surfaces.length, errors: surfaces.filter(x => 'error' in x).length, markupDifferences: evidenceMarkup.filter(x => !x.identical).length });
  }
}
await writeFile('.scratch/session-v3/content-counts.json', JSON.stringify({ totals, authoredItems: content.length, manifestFiles: deletedBatch.length, manifestWithContent: deletedBatch.filter(x => x.contentRef).length }, null, 2));
console.log('PASS independent content inventory: 16 chapter-state dumps; player text written only to the private capture folder.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
