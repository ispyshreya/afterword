// Read-only release verification. Neutral metrics use the ignored scratch root.
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { listPackage, extractFile, statFile } from '@electron/asar';
async function main() {
  const archive=process.argv[2] || '.scratch/session-v3/installed/resources/app.asar';
  const entries=listPackage(archive);
  const compared: string[]=[], mismatches: string[]=[], absentLocal: string[]=[];
  for(const entry of entries) {
    if(!/^\\dist(?:-electron)?\\/.test(entry))continue;
    const file=entry.slice(1);
    if('files' in statFile(archive,file))continue;
    const local=file.replaceAll('\\','/');
    try {
      const bytes=await readFile(local);
      compared.push(local);
      if(!extractFile(archive,file).equals(bytes))mismatches.push(local);
    } catch {absentLocal.push(local);}
  }
  async function files(dir:string):Promise<string[]> {
    return (await Promise.all((await readdir(dir)).map(async name=>{
      const p=join(dir,name);return (await stat(p)).isDirectory()?files(p):[p.replaceAll('\\','/')];
    }))).flat();
  }
  const absentArchive=(await Promise.all(['dist','dist-electron'].map(files))).flat().filter(p=>!compared.includes(p));
  const manifest=await readFile('release/SHA256SUMS.txt','utf8');
  const hashes=[];
  for(const line of manifest.trim().split(/\r?\n/)) {
    const m=line.match(/^([a-fA-F0-9]{64})\s+(.+)$/);if(!m)throw new Error('Invalid checksum row');
    const bytes=await readFile(join('release',m[2]));
    const actual=createHash('sha256').update(bytes).digest('hex');
    hashes.push({file:m[2],expected:m[1].toLowerCase(),actual,bytes:bytes.length,matches:actual===m[1].toLowerCase()});
  }
  const result={archive,productionFilesCompared:compared.length,mismatches,absentLocal,absentArchive,hashes};
  await writeFile('.scratch/session-v3/package-verification.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify({productionFilesCompared:compared.length,mismatches:mismatches.length,absentLocal:absentLocal.length,absentArchive:absentArchive.length,checksumMatches:hashes.filter(x=>x.matches).length,checksumRows:hashes.length}));
  if(mismatches.length||absentLocal.length||absentArchive.length||hashes.some(x=>!x.matches)) {
    console.log('FAIL release verification; inspect neutral package-verification.json metrics.');
    process.exitCode=1;
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
