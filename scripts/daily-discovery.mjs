import {spawnSync} from 'node:child_process';
import {mkdirSync,openSync,closeSync,unlinkSync,appendFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
if(args.some(a=>!['--search','--portals','--openjobdata'].includes(a))) throw Error('Supported options: --search --portals --openjobdata');
for(const f of ['config/profile.yml','portals.yml']) if(!existsSync(join(root,f))) throw Error('Configure '+f+' first');
const dir=join(root,'data','daily-logs');mkdirSync(dir,{recursive:true});
const lock=join(dir,'running.lock');
let fd;
try{fd=openSync(lock,'wx');}catch(e){if(e.code==='EEXIST'){console.error('Discovery already running or stale lock; inspect '+lock);process.exit(1);}throw e;}
const log=join(dir,new Date().toISOString().replace(/[:.]/g,'-')+'.log');
const note=s=>{console.log(s);appendFileSync(log,s+'\n');};
let failed=false;
try{
 const phases=[['ATS',['--phase1']]];
 if(args.includes('--search')) phases.push(['Search',['--phase3','--engine','serper','--limit','15']]);
 if(args.includes('--portals')) phases.push(['Portals',['--phase2']]);
 if(args.includes('--openjobdata')) phases.push(['Open Job Data',['--phase4']]);
 for(const [name,flags] of phases){
  note('Starting '+name);
  const out=openSync(log,'a');
  try{const r=spawnSync(process.execPath,['search-scan.js',...flags],{cwd:root,stdio:['ignore',out,out],timeout:45*60*1000});if(r.status!==0||r.error){failed=true;note(name+' failed: '+(r.error?.message||r.status));}}finally{closeSync(out);}
 }
 if(!existsSync(join(root,'data/pipeline.md')))writeFileSync(join(root,'data/pipeline.md'),'## Pendientes\n\n## Procesadas\n');
 const out=openSync(log,'a');
 try{const r=spawnSync(process.execPath,['scripts/india-queue.mjs'],{cwd:root,stdio:['ignore',out,out],timeout:120000});if(r.status!==0||r.error){failed=true;note('Queue generation failed');}}finally{closeSync(out);}
 note('Finished. Log: '+log);
}finally{closeSync(fd);unlinkSync(lock);}
process.exitCode=failed?1:0;
