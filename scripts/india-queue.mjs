#!/usr/bin/env node
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import yaml from 'js-yaml';
import {assessIndiaEligibility, assessRole} from '../lib/india-eligibility.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pipeline = resolve(root, 'data/pipeline.md');
const out = resolve(root, 'applications/india-review.html');
const indexFile = resolve(root, 'applications/india-review.json');
const args = process.argv.slice(2);
const flag = name => args.includes(name);
const option = name => { const n = args.indexOf(name); return n >= 0 ? args[n+1] : undefined; };
const profilePath = resolve(root, 'config/profile.yml');
const examplePath = resolve(root, 'config/profile.example.yml');
const profile = yaml.load(readFileSync(existsSync(profilePath) ? profilePath : examplePath,'utf8'));
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = value => { try {const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';} };
const allowed = new Set(['new','review','ready','applied','interview','offer','rejected','closed','skipped']);
const states = resolve(root,'data/application-status.json');
const statusData = existsSync(states) ? JSON.parse(readFileSync(states,'utf8')) : {};
const parse = text => text.split(/\r?\n/).map((line,i)=>{
 const match = line.match(/^- \[([ xLD-])\] (https?:\/\/\S+)(.*)$/);
 if (!match) return null;
 const segments = match[3].split(/\s*\|\s*/).map(s=>s.trim()).filter(Boolean);
 return {line:i,marker:match[1],url:match[2],company:segments[0]||'',title:segments[1]||segments[0]||'',location:segments.slice(2).join(' | ')};
}).filter(Boolean);
const key = u => {const p=new URL(u);for(const n of [...p.searchParams.keys()])if(/^utm_|^(?:ref|source|gh_src|lever-source)$/i.test(n))p.searchParams.delete(n);p.hash='';return p.href.replace(/\/$/,'');};

if (flag('--mark')) {
 const url=option('--url'), status=option('--status'), notes=option('--notes') || '';
 if (!safeUrl(url) || !allowed.has(status)) throw Error('Use --mark --url https://... --status applied|interview|offer|rejected|closed|review|ready|skipped');
 const id=key(url), existing=statusData[id];
 if (status==='applied' && !flag('--confirmed')) throw Error('Submitting is manual; after submitting use --confirmed to record "applied"');
 if (existing?.status==='applied' && status==='ready' && !flag('--force')) throw Error('Refusing to reset an applied application');
 statusData[id]={...(existing||{}),status,notes:notes||existing?.notes||'',updated_at:new Date().toISOString(),...(status==='applied'?{applied_at:existing?.applied_at||new Date().toISOString()}:{})};
 mkdirSync(resolve(root,'data'),{recursive:true});writeFileSync(states,JSON.stringify(statusData,null,2)+'\n');console.log('Recorded',status,id);process.exit(0);
}
if (!existsSync(pipeline)) {console.error('No pipeline yet. Run npm run scan:api or npm run scan:search.');process.exit(1);}
const raw=readFileSync(pipeline,'utf8'), lines=parse(raw), seen=new Set();
const queue=[];
for (const item of lines) {
 if (!safeUrl(item.url)) continue;
 const id=key(item.url);
 if (seen.has(id))continue;seen.add(id);
 const role=assessRole(item.title,profile.job_criteria||{});
 const geo=assessIndiaEligibility({location:item.location,title:item.title});
 const status=statusData[id]?.status || (item.marker==='x'||item.marker==='L'?'ready':'new');
 if (['applied','interview','offer','rejected','closed','skipped'].includes(status))continue;
 if (role.status==='reject'||geo.status==='ineligible')continue;
 queue.push({...item,id,role:role.status,eligibility:geo.status,reason:geo.reason,status});
}
const score = x => (x.eligibility.startsWith('eligible')?100:0)+(x.role==='match'?20:0)+(x.status==='ready'?5:0);
queue.sort((a,b)=>score(b)-score(a));
const data=queue.map(({id,url,company,title,location,eligibility,reason,status})=>({id,url,company,title,location,eligibility,reason,status}));
mkdirSync(resolve(root,'applications'),{recursive:true});
writeFileSync(indexFile,JSON.stringify({generated_at:new Date().toISOString(),queue:data},null,2)+'\n');
const stats={eligible:data.filter(x=>x.eligibility.startsWith('eligible')).length,unknown:data.filter(x=>x.eligibility==='unknown').length};
const rows=data.map((j,i)=>`<tr><td>${i+1}</td><td><a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">${esc(j.title)}</a><small>${esc(j.company)}</small></td><td>${esc(j.location||'Not supplied')}</td><td>${esc(j.eligibility)}</td><td>${esc(j.status)}</td><td>${esc(j.reason)}</td></tr>`).join('\n');
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>India job review queue</title><style>body{font:15px system-ui,sans-serif;margin:2rem auto;max-width:1200px;padding:0 1rem;color:#172336}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #ddd;text-align:left;padding:.7rem;vertical-align:top}th{background:#edf3f9}small{display:block;color:#64748b}a{color:#1457aa}p{line-height:1.6}.note{background:#f1f5f9;padding:1rem;border-radius:.5rem}</style></head><body><h1>India-focused application review</h1><p>${stats.eligible} location-confirmed, ${stats.unknown} need verification. Jobs are sorted by location confidence. An unknown job is never considered India-eligible automatically.</p><p class="note">Opening a listing does not count as applying. Review the latest job description, check country eligibility, use the site's application form yourself and record submissions with <code>npm run jobs:mark -- --mark --url "URL" --status applied --confirmed</code>.</p><table><thead><tr><th>#</th><th>Role</th><th>Location</th><th>Eligibility</th><th>Status</th><th>Evidence</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
writeFileSync(out,html);
console.log(`Generated ${out}: ${data.length} jobs, ${stats.eligible} India/global evidence, ${stats.unknown} unknown. No applications submitted.`);
