'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ClipboardCheck, Download, ListChecks, Users } from 'lucide-react';
import type { AdminRole } from '@/types/admin';

const businessManagerUrl = 'https://eshantva-business-manager.abinashgogoi506.chatgpt.site';
const daily = [
  'P0 | Safety: check ventilation, machine and electrical condition. Stop unsafe work.',
  'P1 | Review deadlines, pending orders and blocked tasks.',
  'P2 | Customer enquiries, quotations and follow-up.',
  'P2 | Approved design, slicing, printing and monitoring.',
  'P2 | Quality check, packing, invoice and dispatch.',
  'P3 | Record sales, purchases, payments and expenses in the authorized ledger.',
  'P3 | Check stock consumption and reorder needs.',
  'P4 | Find new customers and update approved catalogue.',
  'P5 | Research demand, competition, licensing and costing.',
  'P6 | Learning, backup, daily report and tomorrow’s priorities.',
];
const training = [
  'Company & office', 'Inventory & procurement', 'Production', 'Accounts & costing', 'Market research', 'Sales & customers', 'Review & assessment',
  'Stock audit and variance', 'Supplier quotation comparison', 'Customer enquiry handling', 'Approved model inspection', 'Slicing and supervised printing', 'QC and packing', 'Weekly review',
  'Sales ledger and reconciliation', 'GST record preparation', 'Product margin analysis', 'Competitor research', 'B2B lead generation', 'Marketing content and conversion tracking', 'Weekly review',
  'Print failure root cause analysis', 'Process optimization test', 'Cash flow and budget draft', 'Inventory reorder planning', 'CRM and backup workflow', 'SOP improvement and staff training', 'Risk and compliance review', 'Independent multi-role simulation', 'Final practical assessment',
];
const advanced = ['Revenue conversion and lost leads','Finance and working capital','Cost and waste analysis','Controlled production optimization','Quality root-cause analysis','Supply rates and reorder levels','Demand, competition and licensing','B2B pipeline and follow-up','Marketing ROI','IT workflow and backup test','Compliance reconciliation','SOP and skill assessment'];
const statuses = ['Pending', 'In progress', 'Blocked', 'Completed'] as const;
type Status = (typeof statuses)[number];
type Task = {id:string;title:string;priority:string;due:string;status:Status};
type RecordSet = {daily:Record<string,number[]>;training:number[];advanced:number[];tasks:Task[];reports:Record<string,string>};
const blank=():RecordSet=>({daily:{},training:[],advanced:[],tasks:[],reports:{}});
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const isoDate=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
const indices=(v:unknown,max:number):number[]=>{
  if(Array.isArray(v))return [...new Set(v.filter((n):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<max))];
  // Offline Employee Manager exports checkboxes as keyed booleans.
  if(v&&typeof v==='object')return Object.entries(v).filter(([k,b])=>b===true&&/^\d+$/.test(k)&&Number(k)<max).map(([k])=>Number(k));
  return [];
};
function normalize(v:unknown):RecordSet{
  if(!v||typeof v!=='object')throw new Error('Invalid backup.');
  const d=v as Record<string,unknown>;
  if(!Array.isArray(d.tasks)||!d.daily||!d.reports||!(d.training||d.days)||!d.advanced)throw new Error('Invalid backup.');
  const dailyRecords:Record<string,number[]>={};
  for(const [k,value] of Object.entries(d.daily).slice(0,4000))if(isoDate(k))dailyRecords[k]=indices(value,daily.length);
  const reports:Record<string,string>={};
  for(const [k,value] of Object.entries(d.reports).slice(0,4000))if(isoDate(k)&&typeof value==='string')reports[k]=value.slice(0,4000);
  const tasks=d.tasks.slice(0,1000).flatMap((x,i)=>{
    if(!x||typeof x!=='object')return [];
    const t=x as Record<string,unknown>;
    if(typeof t.title!=='string'||!t.title.trim())return [];
    const priority=String(t.priority??t.p??'P3');
    return [{id:typeof t.id==='string'&&t.id?t.id:'import-'+i+'-'+crypto.randomUUID(),title:t.title.trim().slice(0,160),priority:/^P[0-6]$/.test(priority)?priority:'P3',due:isoDate(t.due)?t.due:'',status:statuses.includes(t.status as Status)?t.status as Status:'Pending' as Status}];
  });
  return {daily:dailyRecords,training:indices(d.training??d.days,training.length),advanced:indices(d.advanced,advanced.length),tasks,reports};
}

export function AdminEmployeeOperations({role,userId}:{role:AdminRole;userId:string}){
  const key='eshantva-operations-v2:'+userId;
  const [data,setData]=useState<RecordSet>(blank);
  const [ready,setReady]=useState(false);
  const [tab,setTab]=useState('Daily tasks');
  const [date,setDate]=useState(today);
  const [task,setTask]=useState('');
  const [priority,setPriority]=useState('P3');
  const [due,setDue]=useState('');
  const [message,setMessage]=useState('');
  useEffect(()=>{
    try{const raw=localStorage.getItem(key);if(raw)setData(normalize(JSON.parse(raw)));setReady(true);}
    catch{setMessage('Local records could not be read. Import a saved backup before continuing.');setReady(true);}
  },[key]);
  function save(next:RecordSet){
    try{localStorage.setItem(key,JSON.stringify(next));setData(next);setMessage('Saved on this browser.');}
    catch{setMessage('Could not save. Export your current records before closing the page.');}
  }
  function toggle(group:'daily'|'training'|'advanced',i:number){
    const prev=group==='daily'?(data.daily[date]??[]):data[group];
    const next=prev.includes(i)?prev.filter(n=>n!==i):[...prev,i];
    save(group==='daily'?{...data,daily:{...data.daily,[date]:next}}:{...data,[group]:next});
  }
  function addTask(e:FormEvent){e.preventDefault();if(!task.trim())return;if(data.tasks.length>=1000){setMessage('Task limit reached. Export records and remove completed tasks.');return;}save({...data,tasks:[...data.tasks,{id:crypto.randomUUID(),title:task.trim().slice(0,160),priority,due,status:'Pending'}]});setTask('');}
  function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ESHANTVA-employee-operations-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  async function restore(file:File|undefined){
    if(!file)return;try{if(file.size>5_000_000)throw new Error('Backup is too large.');const next=normalize(JSON.parse(await file.text()));if(window.confirm('Replace this browser’s employee operations records with the selected backup?'))save(next);}
    catch{setMessage('Invalid or oversized backup; existing records were not changed.');}
  }
  function checks(items:string[],group:'daily'|'training'|'advanced'){
    const selected=group==='daily'?(data.daily[date]??[]):data[group];
    return <div className="employee-checks">{items.map((label,i)=><label key={i}><input type="checkbox" disabled={!ready} checked={selected.includes(i)} onChange={()=>toggle(group,i)}/><span>{group==='training'?'Day '+(i+1)+' · ':''}{label}</span></label>)}</div>;
  }
  return <section className="admin-order-panel employee-operations" aria-labelledby="employee-operations-heading">
    <div className="admin-section-head"><div><span className="admin-kicker">INTERNAL WORKSPACE</span><h2 id="employee-operations-heading"><Users size={23}/> Employee operations</h2><p>Daily work, training and follow-up for authorized staff.</p></div>
    {role==='ADMIN'&&<a className="admin-dashboard-link" href={businessManagerUrl} target="_blank" rel="noopener noreferrer">Open private Business Manager</a>}</div>
    {role==='ADMIN'&&<p className="admin-helper-copy">Business Manager opens with its own private sign-in. Stock, income, expenses, cash box and owner transactions stay in that separate ledger; they are not copied to the public website.</p>}
    <div className="employee-local-note"><strong>Local work records</strong><p>Saved in this browser for this signed-in staff profile, not a shared cloud task system. Do not enter customer details, confidential records, passwords or financial data. Export a backup before clearing browser data.</p></div>
    <div className="employee-metrics"><article><ListChecks size={19}/><span>Daily checks</span><strong>{(data.daily[date]??[]).length}/{daily.length}</strong></article><article><ClipboardCheck size={19}/><span>Training</span><strong>{data.training.length}/{training.length}</strong></article><article><Users size={19}/><span>Open tasks</span><strong>{data.tasks.filter(t=>t.status!=='Completed').length}</strong></article></div>
    <nav className="employee-tabs" aria-label="Employee operations">{['Daily tasks','Training','Advanced tasks','Task manager','Daily report','Backup'].map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    {(tab==='Daily tasks'||tab==='Daily report')&&<label className="employee-field">Work date <input type="date" value={date} onChange={e=>{if(isoDate(e.target.value))setDate(e.target.value)}}/></label>}
    {tab==='Daily tasks'&&checks(daily,'daily')}
    {tab==='Training'&&<><p>Mark completion after practical verification by an authorized supervisor.</p>{checks(training,'training')}</>}
    {tab==='Advanced tasks'&&<><p>Record baseline, result and evidence in the approved work process.</p>{checks(advanced,'advanced')}</>}
    {tab==='Task manager'&&<><form onSubmit={addTask} className="employee-task-form"><label className="employee-field">Task<input value={task} required maxLength={160} onChange={e=>setTask(e.target.value)} placeholder="Work to complete"/></label><label className="employee-field">Priority<select value={priority} onChange={e=>setPriority(e.target.value)}>{Array.from({length:7},(_,i)=><option key={i}>P{i}</option>)}</select></label><label className="employee-field">Due date<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label><button className="admin-quiet-button" disabled={!ready}>Add task</button></form>
      {data.tasks.length?<div className="employee-task-list">{[...data.tasks].sort((a,b)=>a.priority.localeCompare(b.priority)||(a.due||'9999').localeCompare(b.due||'9999')).map(t=><article key={t.id}><span><strong>{t.priority} · {t.title}</strong><small>Due: {t.due||'Not set'}</small></span><select aria-label={'Status '+t.title} value={t.status} disabled={!ready} onChange={e=>save({...data,tasks:data.tasks.map(x=>x.id===t.id?{...x,status:e.target.value as Status}:x)})}>{statuses.map(s=><option key={s}>{s}</option>)}</select>{role==='ADMIN'&&<button type="button" className="admin-quiet-button" disabled={!ready} onClick={()=>{if(window.confirm('Remove this local task?'))save({...data,tasks:data.tasks.filter(x=>x.id!==t.id)})}}>Remove</button>}</article>)}</div>:<p>No tasks recorded.</p>}</>}
    {tab==='Daily report'&&<label className="employee-field">Daily work summary<textarea rows={6} maxLength={4000} value={data.reports[date]??''} placeholder="Completed work, issues, approvals needed, and next priorities. No confidential data." disabled={!ready} onChange={e=>save({...data,reports:{...data.reports,[date]:e.target.value}})}/></label>}
    {tab==='Backup'&&<div className="employee-backup"><button type="button" className="admin-quiet-button" onClick={download} disabled={!ready}><Download size={17}/> Export local backup</button><label className="employee-field">Import offline Employee Manager JSON backup<input type="file" accept=".json,application/json" disabled={!ready} onChange={e=>{void restore(e.target.files?.[0]);e.target.value=''}}/></label></div>}
    {message&&<p role="status" className="admin-helper-copy">{message}</p>}
  </section>;
}
