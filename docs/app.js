(function(){
const INC=DATA.incidents, LEG=DATA.legislation.filter(l=>!l.review), EXCL=DATA.legislation.filter(l=>l.review);
const YEARS=[2020,2021,2022,2023,2024];
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uniq=a=>[...new Set(a.filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y)));
const count=(arr,f)=>{const m={};arr.forEach(e=>{const v=f(e);(Array.isArray(v)?v:[v]).forEach(x=>{x=x||'Not recorded';m[x]=(m[x]||0)+1})});return Object.entries(m).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))};
const safeUrl=u=>/^https?:\/\//.test(u||'')?u:null;
const link=(u,t)=>safeUrl(u)?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`:'';
const FEAT=[...INC].sort((a,b)=>String(b.date||b.year).localeCompare(String(a.date||a.year))).slice(0,5);

/* Legislation in the 2020–2024 tables excludes pre-2020 laws; the map and state pages keep them. */
const LEG_SCOPE=LEG.filter(l=>!l.pre2020);
const BILLS=LEG_SCOPE.filter(l=>l.type==='Bill');
const OPT={'Disclosure':'B','Prohibition':'C','Disclosure and prohibition':'B + C','Study or other':'D','Not classified':'E'};
const DESIGNS=['Disclosure','Prohibition','Disclosure and prohibition','Study or other','Not classified'];
const optLabel=d=>OPT[d]||'E';

const ABBR={Alabama:'AL',Alaska:'AK',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE','District of Columbia':'DC',Florida:'FL',Georgia:'GA',Hawaii:'HI',Idaho:'ID',Illinois:'IL',Indiana:'IN',Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY'};
const STATES=Object.keys(ABBR).sort();

/* ---------- state status as of Dec 31, 2024 ---------- */
function stateInfo(name){
  const recs=LEG.filter(l=>l.state===name);
  const enactedBills=recs.filter(l=>l.type==='Bill'&&l.outcome==='Enacted');
  const enactedLaws=enactedBills.length?enactedBills:recs.filter(l=>l.type==='Statute');
  let status='None';
  if(recs.some(l=>l.outcome==='Enacted'))status='Enacted';
  else if(recs.some(l=>l.outcome==='Pending'||l.outcome==='Passed'))status='Pending';
  else if(recs.length)status='Failed';
  return {name,recs,status,enacted:enactedLaws,bills:recs.filter(l=>l.type==='Bill')};
}
const SI={};STATES.forEach(s=>SI[s]=stateInfo(s));
const STATUS_LABEL={Enacted:'Law enacted',Pending:'Legislation pending',Failed:'Bills failed or vetoed',None:'No data'};
function tipHtml(name){
  const s=SI[name];
  let h=`<b>${esc(name)}</b><br>${esc(STATUS_LABEL[s.status])}`;
  if(s.enacted.length)h+='<br>'+s.enacted.slice(0,4).map(l=>`${esc(l.bill)} (${l.year})`).join(', ')+(s.enacted.length>4?`, +${s.enacted.length-4} more`:'');
  else if(s.bills.length)h+=`<br>${s.bills.length} bill${s.bills.length>1?'s':''} tracked`;
  return h+'<br><small>Click for details</small>';
}

/* ---------- map ---------- */
const SMALL=['VT','NH','MA','RI','CT','NJ','DE','MD','DC'];
function mapHtml(){
  const feats=topojson.feature(US_TOPO,US_TOPO.objects.states).features;
  const path=d3.geoPath();
  const paths=feats.map(f=>{const n=f.properties.name,a=ABBR[n];if(!a)return'';const s=SI[n].status;
    return `<path class="st ${s}" d="${path(f)}" tabindex="0" role="link" data-state="${esc(n)}" aria-label="${esc(n)}: ${esc(STATUS_LABEL[s])}"></path>`}).join('');
  const boxes=SMALL.map((a,i)=>{const n=Object.keys(ABBR).find(k=>ABBR[k]===a),s=SI[n].status,x=975+(i%2)*46,y=250+Math.floor(i/2)*44;
    return `<g class="stbox"><rect class="st ${s}" x="${x}" y="${y}" width="40" height="34" rx="6" tabindex="0" role="link" data-state="${esc(n)}" aria-label="${esc(n)}: ${esc(STATUS_LABEL[s])}"></rect><text class="${s}" x="${x+20}" y="${y+22}" text-anchor="middle">${a}</text></g>`}).join('');
  const labels=feats.map(f=>{const n=f.properties.name,a=ABBR[n];if(!a||SMALL.includes(a))return'';const c=path.centroid(f);if(isNaN(c[0]))return'';
    const adj={FL:[12,8],LA:[-12,0],MI:[10,12],AK:[0,0]};const o=adj[a]||[0,0];return `<text class="lb ${SI[n].status}" x="${c[0]+o[0]}" y="${c[1]+o[1]+4}" text-anchor="middle">${a}</text>`}).join('');
  const cnt=k=>STATES.filter(s=>SI[s].status===k).length;
  return `<div class="mapwrap"><svg viewBox="0 0 1075 610" role="group" aria-label="Map of state laws on deepfakes in elections, as of 2024">${paths}${boxes}${labels}</svg><div class="maptip" id="maptip" hidden></div></div>
  <ul class="legend"><li><i class="sw Enacted"></i>Law enacted (${cnt('Enacted')})</li><li><i class="sw Pending"></i>Legislation pending (${cnt('Pending')})</li><li><i class="sw Failed"></i>Bills failed or vetoed (${cnt('Failed')})</li><li><i class="sw None"></i>No data (${cnt('None')})</li></ul>
  <p class="small">Status as of Dec. 31, 2024. A state shows its most advanced outcome: enacted, then pending, then failed or vetoed. "No data" means neither source lists a bill for that state. Hover a state for details and click it to open its page. Laws passed in 2025 or later are not counted.</p>`;
}
function wireMap(){
  const tip=$('#maptip');if(!tip)return;const wrap=tip.parentElement;
  const show=(el,x,y)=>{tip.innerHTML=tipHtml(el.dataset.state);tip.hidden=false;const r=wrap.getBoundingClientRect();let l=x-r.left+14,t=y-r.top+14;if(l>r.width-190)l=x-r.left-190;tip.style.left=l+'px';tip.style.top=t+'px'};
  wrap.querySelectorAll('[data-state]').forEach(el=>{
    el.addEventListener('pointermove',e=>show(el,e.clientX,e.clientY));
    el.addEventListener('pointerleave',()=>{tip.hidden=true});
    el.addEventListener('focus',()=>{const b=el.getBoundingClientRect();show(el,b.left+b.width/2,b.top+b.height/2)});
    el.addEventListener('blur',()=>{tip.hidden=true});
    el.addEventListener('click',()=>{location.hash='state/'+encodeURIComponent(el.dataset.state)});
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();location.hash='state/'+encodeURIComponent(el.dataset.state)}});
  });
}

/* ---------- charts ---------- */
const yearData=(arr,f)=>{const m=Object.fromEntries(count(arr,f));return YEARS.map(y=>[String(y),m[String(y)]||0])};
const CHARTS={
  incYear:{title:'Incidents by year',desc:'When each U.S. incident occurred.',data:()=>yearData(INC,e=>String(e.year)),unit:'incidents',vertical:true,about:'U.S. incidents only. 2024 is dominated by the WIRED AI Elections Project. Earlier years come from public reporting, so the rise reflects collection effort as well as real growth.'},
  category:{title:'Incident category',desc:'The purpose assigned to each incident.',data:()=>count(INC,e=>e.category),unit:'incidents',about:'Categories follow the WIRED AI Elections Project labels (for example Campaigning, Sow discord/confusion, Voting misinformation).'},
  intent:{title:'Deceptive intent',desc:'Whether the use was meant to deceive.',data:()=>count(INC,e=>e.deceptive),unit:'incidents',about:'"Yes" means deceptive intent was recorded. "Unclear" is used where the creator\'s intent was not established.'},
  outcome:{title:'Bill outcomes as of 2024',desc:'What happened to U.S. state deepfake election bills.',data:()=>count(BILLS,e=>e.outcome),unit:'bills',about:'One record per bill, merged across Public Citizen, NCSL and LegiScan. Outcome is the last status recorded on or before Dec. 31, 2024; a bill still pending then may have been decided later.'},
  design:{title:'Bills by framework option',desc:'Which policy option each bill resembles.',data:()=>count(BILLS,e=>OPT[e.design]+' ('+e.design+')'),unit:'bills',about:'Option labels come from keywords in the official title and summary. B is Disclosure Mandate, C is Narrow Prohibition, D is Study or other. E is Unlabeled: bills with titles and summaries that mention neither, or LegiScan had no match.'},
  year:{title:'Bills by year',desc:'Bills by the year of their latest recorded action.',data:()=>yearData(BILLS,e=>String(e.year)),unit:'bills',vertical:true,about:'Year is the latest action date on or before 2024. Bills introduced only in 2025 or later are excluded.'},
  enactedState:{title:'Enacted bills by state',desc:'States with enacted deepfake election bills, 2020–2024.',data:()=>count(BILLS.filter(e=>e.outcome==='Enacted'),e=>e.state),unit:'bills',about:'Counts enacted bills in 2020–2024. Laws from before 2020 (California and Texas, 2019) are shown on the map but not here.'},
  lawType:{title:'Disclosure vs. prohibition',desc:'Type of state election deepfake statute in force by 2024.',data:()=>count(LEG.filter(e=>e.type==='Statute'),e=>e.lawType),unit:'statutes',about:'From the NCSL statute table. Statutes first enacted in 2025 or later are excluded.'}
};

/* ---------- views ---------- */
const views={};
let carIdx=0,carTimer=null;
const enactedStates=STATES.filter(s=>SI[s].status==='Enacted');

views.overview=()=>`<h1>U.S. election deepfakes, 2020–2024</h1>
<p class="lede">Documented deepfakes and cheapfakes in U.S. elections, alongside the state laws written in response. Browse incidents, compare state laws on the map, and explore patterns.</p>
<div class="note">Pre-2024 U.S. coverage is thin, so these numbers are not a complete count.</div>
<div class="stats">
 <div class="stat"><b>${INC.length}</b><span>U.S. incidents</span></div>
 <div class="stat"><b>${enactedStates.length}</b><span>states with an enacted law by end of 2024</span></div>
 <div class="stat"><b>${BILLS.length}</b><span>bills tracked, 2020–2024</span></div>
 <div class="stat"><b>${BILLS.filter(b=>b.outcome==='Enacted').length}</b><span>bills enacted</span></div>
</div>
<h2>State laws on election deepfakes</h2>
${mapHtml()}
<div class="cta">
 <a href="#incidents"><b>Browse incidents →</b>Search and filter U.S. incidents.</a>
 <a href="#legislation"><b>Browse legislation →</b>State bills and statutes with source links.</a>
 <a href="#visualizations"><b>Explore visualizations →</b>Charts with downloads and data tables.</a>
 <a href="#analysis"><b>Read the policy analysis →</b>Eight-step recommendation for a state legislature.</a>
</div>
${fitHtml()}
<h2>Featured examples</h2>
<div class="car" id="car">${carHtml()}</div>`;
function fitHtml(){
  const inB=b=>b.design==='Disclosure'||b.design==='Disclosure and prohibition', inC=b=>b.design==='Prohibition'||b.design==='Disclosure and prohibition';
  const n=(f)=>BILLS.filter(f).length, en=(f)=>BILLS.filter(b=>f(b)&&b.outcome==='Enacted').length;
  const dec=INC.filter(e=>e.deceptive==='Yes').length,dis=INC.filter(e=>e.deceptive==='No').length,unc=INC.filter(e=>e.deceptive==='Unclear').length;
  const unl=BILLS.filter(b=>b.design==='Not classified').length, nD=BILLS.filter(b=>b.design==='Study or other').length;
  const tag=(t)=>`<span class="pill fit">${t}</span>`;
  const r=(lab,what,data,gap)=>`<tr><td>${lab}</td><td>${what}</td><td>${data}</td><td>${gap}</td></tr>`;
  return `<h2 id="fit">How this data fits the policy analysis</h2>
<p class="lede">The <a href="#analysis">policy analysis</a> compares four options on five criteria. This table shows which records inform each part, and where the data has nothing to say. Every record in the tables below carries the same labels.</p>
<div class="scroll"><table class="fit"><thead><tr><th>Framework part</th><th>Data that fits</th><th>What the data show</th><th>Gap</th></tr></thead><tbody>
${r(tag('Step 1–2')+' Problem and evidence','Incidents, labeled <b>Deceptive</b>, <b>Disclosed</b> or <b>Unclear</b>',`${INC.length} incidents: ${dec} deceptive, ${dis} disclosed, ${unc} unclear`,'Counts incidents, not reach or effect on voters')}
${r(tag('A')+' Let Present Trends Continue','States with no enacted law in 2024',`${STATES.length-enactedStates.length} of ${STATES.length} jurisdictions`,'Does not show whether existing law covers deepfakes')}
${r(tag('B')+' Disclosure Mandate','Statutes and bills tagged Disclosure',`${n(inB)} bills (${en(inB)} enacted), ${LEG.filter(l=>l.type==='Statute'&&/Disclosure/.test(l.design)).length} statutes`,'No enforcement data')}
${r(tag('C')+' Narrow Prohibition','Statutes and bills tagged Prohibition',`${n(inC)} bills (${en(inC)} enacted), ${LEG.filter(l=>l.type==='Statute'&&/Prohibition/.test(l.design)).length} statutes`,'No court-ruling data')}
${r(tag('D')+' Election-Office Response','Bills for task forces, studies or office duties',`${nD} bills`,'No budget or staffing data')}
${r(tag('E')+' Unlabeled','Bills whose title and summary do not say which design',`${unl} of ${BILLS.length} bills`,'Open each record to read it')}
${r(tag('Criteria')+' Effectiveness, legal durability, enforceability, cost, speech','Only effectiveness is partly informed, by the incident labels','Disclosed incidents fall outside a ban; deceptive ones are the target','Nothing in the tracker measures the other four criteria')}
</tbody></table></div>
<p class="small">Option tags for bills come from keywords in each bill's official title and summary, so they are a guide, not a legal reading. Statutes use NCSL's own Disclosure or Prohibition type.</p>`;
}
function carHtml(){
  const e=FEAT[carIdx%FEAT.length];
  return `<div class="meta"><span class="pill">${esc(e.date||e.year)}</span> <span class="pill">${esc(e.category)}</span></div>
  <h3>${esc(e.title)}</h3>
  <p>Deceptive intent: <span class="pill ${esc(e.deceptive)}">${esc(e.deceptive)}</span></p>
  <div class="bar"><button data-car="-1">← Previous</button><span>${carIdx%FEAT.length+1} / ${FEAT.length}</span><button data-car="1">Next →</button><span class="sp"></span><button data-open="${esc(e.id)}">View details</button></div>`;
}

const IS={q:'',year:'',category:'',deceptive:'',sort:'newest',page:1};
views.incidents=()=>{
  const sel=(id,label,vals,cur)=>`<div><label for="${id}">${label}</label><select id="${id}"><option value="">All</option>${vals.map(v=>`<option ${String(v)===String(cur)?'selected':''}>${esc(v)}</option>`).join('')}</select></div>`;
  return `<h1>Browse incidents</h1><p class="lede">U.S. election deepfakes and cheapfakes, 2020–2024.</p>
<div class="filters">
 <div><label for="iq">Search titles</label><input id="iq" placeholder="Search" value="${esc(IS.q)}"></div>
 ${sel('iy','Year',YEARS,IS.year)}
 ${sel('ik','Category',uniq(INC.map(e=>e.category)),IS.category)}
 ${sel('id','Deceptive intent (<a href="#about">how decided</a>)',['Yes','No','Unclear'],IS.deceptive)}
 <div><label for="is">Sort by</label><select id="is">${[['newest','Newest first'],['title','Title A–Z'],['category','Category']].map(o=>`<option value="${o[0]}" ${IS.sort===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div>
</div>
<div id="ilist"></div>`;
};
function incList(){
  let r=INC.filter(e=>(!IS.q||(e.title+e.category+(e.cheapfake||'')).toLowerCase().includes(IS.q.toLowerCase()))&&(!IS.year||String(e.year)===IS.year)&&(!IS.category||e.category===IS.category)&&(!IS.deceptive||e.deceptive===IS.deceptive));
  if(IS.sort==='newest')r.sort((a,b)=>String(b.date||b.year).localeCompare(String(a.date||a.year)));else r.sort((a,b)=>String(a[IS.sort]).localeCompare(String(b[IS.sort])));
  const per=12,pages=Math.max(1,Math.ceil(r.length/per));IS.page=Math.min(IS.page,pages);
  const s=r.slice((IS.page-1)*per,IS.page*per);
  $('#ilist').innerHTML=`<div class="bar"><b>${r.length} of ${INC.length} incidents</b><span class="sp"></span><button id="iclear">Clear filters</button></div>
  <div class="grid">${s.map(e=>`<article class="card"><div class="meta"><span>${esc(e.date||e.year)}</span><span>${esc(e.source)}</span></div>
   <button class="title" data-open="${esc(e.id)}">${esc(e.title)}</button>
   <div><span class="pill">${esc(e.category)}</span> <span class="pill ${esc(e.deceptive)}">Deceptive: ${esc(e.deceptive)}</span> <span class="pill fit" title="How this record fits the policy analysis">${esc(fitInc(e))}</span></div>
   ${e.cheapfake?`<div class="meta">Method: ${esc(e.cheapfake)}</div>`:''}
   <div class="row"><button data-open="${esc(e.id)}">View details</button>${link(e.url,'Original source')}</div></article>`).join('')||'<p>No incidents match.</p>'}</div>
  <div class="pager"><button id="ip" ${IS.page<=1?'disabled':''}>Previous</button><span>Page ${IS.page} of ${pages}</span><button id="in" ${IS.page>=pages?'disabled':''}>Next</button></div>`;
}
function fitInc(e){return e.deceptive==='Yes'?'Fits: target of B and C':e.deceptive==='No'?'Fits: outside a ban, labeled':'Fits: intent unclear'}
function openInc(id){
  const e=INC.find(x=>x.id===id);if(!e)return;
  $('#dlgBody').innerHTML=`<h2 style="margin-top:0">${esc(e.title)}</h2><dl>
   <dt>Category</dt><dd>${esc(e.category)}</dd>
   <dt>Deceptive intent</dt><dd>${esc(e.deceptive)}</dd><dt>Framework fit</dt><dd>${esc(fitInc(e))}</dd><dt>Date</dt><dd>${esc(e.date||e.year)}</dd>
   <dt>Method</dt><dd>${esc(e.cheapfake||'Not recorded')}</dd><dt>Estimated cost</dt><dd>${esc(e.cost||'Not recorded')}</dd>
   ${e.note?`<dt>Notes</dt><dd>${esc(e.note)}</dd>`:''}<dt>Dataset</dt><dd>${esc(e.dataset)}</dd><dt>Source</dt><dd>${link(e.url,e.source||'Open source')}</dd></dl>
   <p class="note">Inclusion does not establish that the media is fake. Open the source to inspect it in context.</p>
   <button data-close>Close</button>`;
  $('#dlg').showModal();
}

const LS={q:'',state:'',outcome:'',source:'',type:'',design:'',sort:'state',dir:1,page:1};
views.legislation=()=>{
  const sel=(id,label,vals,cur)=>`<div><label for="${id}">${label}</label><select id="${id}"><option value="">All</option>${vals.map(v=>`<option ${v===cur?'selected':''}>${esc(v)}</option>`).join('')}</select></div>`;
  return `<h1>Browse legislation</h1>
<p class="lede">State bills and statutes on deepfakes in elections, 2020–2024, merged from Public Citizen, NCSL and LegiScan. Status is as of Dec. 31, 2024.</p>
<div class="filters">
 <div><label for="lq">Search</label><input id="lq" placeholder="State, bill, title or summary" value="${esc(LS.q)}"></div>
 ${sel('ls','State',STATES,LS.state)}
 ${sel('lo','Outcome',['Enacted','Passed','Pending','Vetoed','Failed'],LS.outcome)}
 ${sel('lsrc','Source',['NCSL','Public Citizen','LegiScan'],LS.source)}
 ${sel('ld','Design (framework option)',DESIGNS,LS.design)}
 ${sel('lt','Record type',['Bill','Statute'],LS.type)}
</div>
<div id="llist"></div>`;
};
function legList(){
  let r=LEG_SCOPE.filter(e=>(!LS.state||e.state===LS.state)&&(!LS.outcome||e.outcome===LS.outcome)&&(!LS.source||e.source.includes(LS.source))&&(!LS.type||e.type===LS.type)&&(!LS.design||e.design===LS.design)&&(!LS.q||[e.state,e.bill,e.title,e.summary,e.status].join(' ').toLowerCase().includes(LS.q.toLowerCase())));
  r.sort((a,b)=>LS.dir*String(a[LS.sort]==null?'':a[LS.sort]).localeCompare(String(b[LS.sort]==null?'':b[LS.sort]),undefined,{numeric:true}));
  const per=25,pages=Math.max(1,Math.ceil(r.length/per));LS.page=Math.min(LS.page,pages);
  const s=r.slice((LS.page-1)*per,LS.page*per);
  const th=(k,l)=>`<th data-sort="${k}">${l}${LS.sort===k?(LS.dir>0?' ▲':' ▼'):''}</th>`;
  window.__legRows=r;
  $('#llist').innerHTML=`<div class="bar"><b>${r.length} of ${LEG_SCOPE.length} records</b><span class="sp"></span><button id="lcsv">Download CSV</button><button id="lclear">Reset filters</button></div>
  <div class="scroll"><table><thead><tr>${th('state','State')}${th('bill','Bill')}${th('title','Title')}${th('design','Option')}${th('outcome','Outcome')}${th('year','Year')}${th('source','Source')}<th></th></tr></thead><tbody>
  ${s.map((e,i)=>`<tr><td><a href="#state/${encodeURIComponent(e.state)}">${esc(e.state)}</a></td><td>${safeUrl(e.url)?link(e.url,e.bill):esc(e.bill)}</td><td>${esc(e.title||e.lawType||'')}</td><td><span class="pill fit" title="${esc(e.design)}">${esc(optLabel(e.design))}</span></td><td><span class="pill ${e.outcome}">${esc(e.outcome)}</span></td><td>${e.year||''}</td><td>${esc(e.source)}</td><td><button data-leg="${(LS.page-1)*per+i}">Details</button></td></tr>`).join('')||'<tr><td colspan="8">No records match.</td></tr>'}
  </tbody></table></div>
  <div class="pager"><button id="lp" ${LS.page<=1?'disabled':''}>Previous</button><span>Page ${LS.page} of ${pages}</span><button id="ln" ${LS.page>=pages?'disabled':''}>Next</button></div>`;
}
function legDetail(e){
  return `<h2 style="margin-top:0">${esc(e.state)}: ${esc(e.bill)}</h2><dl>
  ${e.title?`<dt>Title</dt><dd>${esc(e.title)}</dd>`:''}
  <dt>Framework option</dt><dd>${esc(optLabel(e.design))} (${esc(e.design)})</dd><dt>Status</dt><dd>${esc(e.status)}</dd><dt>Outcome</dt><dd>${esc(e.outcome)} (as of 2024)</dd><dt>Year</dt><dd>${e.year||'Not recorded'}</dd>
  ${e.lawType?`<dt>Statute type</dt><dd>${esc(e.lawType)}</dd>`:''}
  ${e.summary?`<dt>Summary</dt><dd>${esc(e.summary)}</dd>`:''}
  ${e.penalties?`<dt>Penalties</dt><dd>${esc(e.penalties)}</dd>`:''}
  <dt>Source</dt><dd>${esc(e.source)}</dd><dt>Official record</dt><dd>${link(e.url,'Open record')||'Not linked'}</dd></dl><button data-close>Close</button>`;
}
function openLeg(i){const e=window.__legRows[i];if(!e)return;$('#dlgBody').innerHTML=legDetail(e);$('#dlg').showModal()}
function openLegRec(i){const e=window.__stateRecs[i];if(!e)return;$('#dlgBody').innerHTML=legDetail(e);$('#dlg').showModal()}

views.state=(name)=>{
  const s=SI[name];if(!s)return `<p><a href="#visualizations">← Back to map</a></p><h1>State not found</h1>`;
  const recs=[...s.recs].sort((a,b)=>({Enacted:0,Vetoed:1,Passed:2,Pending:3,Failed:4}[a.outcome]-{Enacted:0,Vetoed:1,Passed:2,Pending:3,Failed:4}[b.outcome])||b.year-a.year);
  window.__stateRecs=recs;
  const prev=STATES[(STATES.indexOf(name)+STATES.length-1)%STATES.length],next=STATES[(STATES.indexOf(name)+1)%STATES.length];
  return `<p><a href="#visualizations">← Back to map</a></p>
  <h1>${esc(name)}</h1>
  <p class="lede"><span class="pill ${s.status==='None'?'':s.status}">${esc(STATUS_LABEL[s.status])}</span> as of Dec. 31, 2024.</p>
  ${s.enacted.length?`<h2>Enacted</h2><div class="grid">${s.enacted.map(l=>`<article class="card"><div class="meta"><span>${l.pre2020?'Before 2020':l.year}</span><span>${esc(l.source)}</span></div><h3>${esc(l.bill)}</h3><p>${esc(l.title||l.summary||l.status)}</p><div class="row"><button data-staterec="${recs.indexOf(l)}">Details</button>${link(l.url,'Official record')}</div></article>`).join('')}</div>`:'<p>No law enacted in this state by the end of 2024 in the sources reviewed.</p>'}
  <h2>All recorded legislation (${recs.length})</h2>
  ${recs.length?`<div class="scroll"><table><thead><tr><th>Bill</th><th>Title</th><th>Option</th><th>Outcome</th><th>Year</th><th>Source</th><th></th></tr></thead><tbody>${recs.map((l,i)=>`<tr><td>${safeUrl(l.url)?link(l.url,l.bill):esc(l.bill)}</td><td>${esc(l.title||l.lawType||'')}</td><td><span class="pill fit">${esc(optLabel(l.design))}</span></td><td><span class="pill ${l.outcome}">${esc(l.outcome)}</span></td><td>${l.pre2020?'Before 2020':l.year}</td><td>${esc(l.source)}</td><td><button data-staterec="${i}">Details</button></td></tr>`).join('')}</tbody></table></div>`:'<p>Nothing recorded.</p>'}
  <div class="bar"><a href="#state/${encodeURIComponent(prev)}">← ${esc(prev)}</a><span class="sp"></span><a href="#state/${encodeURIComponent(next)}">${esc(next)} →</a></div>`;
};

const VS={mode:'count',orient:null};
views.visualizations=(chart)=>{
  if(chart&&CHARTS[chart])return chartPage(chart);
  return `<h1>Patterns in the collection</h1><p class="lede">Start with the map, then select a tile to examine a chart, its definitions and the data behind it.</p>
  <h2>State laws on election deepfakes</h2>${mapHtml()}
  <h2>Charts</h2>
  <div class="charts">${Object.entries(CHARTS).map(([k,c])=>{const d=c.data();return `<a class="tile" href="#visualizations?chart=${k}" style="text-decoration:none;color:inherit;display:block"><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p>${hbars(d.slice(0,5),d.reduce((a,x)=>a+x[1],0),'count')}<small>${d.reduce((a,x)=>a+x[1],0)} ${c.unit} · Explore chart</small></a>`}).join('')}</div>`;
};
function hbars(d,total,mode){
  const max=Math.max(...d.map(x=>x[1]),1);
  return d.map(([k,v])=>`<div class="hb"><span>${esc(k)}</span><span class="t"><span class="f" style="display:block;width:${v/max*100}%"></span></span><span class="n">${mode==='pct'?(total?(v/total*100).toFixed(1):0)+'%':v}</span></div>`).join('');
}
function chartPage(k){
  const c=CHARTS[k],d=c.data(),total=d.reduce((a,x)=>a+x[1],0);
  const orient=VS.orient||(c.vertical?'v':'h');
  const max=Math.max(...d.map(x=>x[1]),1);
  const pct=v=>total?(v/total*100).toFixed(1):'0.0';
  const body=orient==='h'?hbars(d,total,VS.mode):`<div class="vb">${d.map(([a,v])=>`<div><span>${VS.mode==='pct'?pct(v)+'%':v}</span><i style="height:${v/max*85}%"></i><small>${esc(a)}</small></div>`).join('')}</div>`;
  return `<p><a href="#visualizations">← All visualizations</a></p><h1>${esc(c.title)}</h1><p class="lede">${esc(c.desc)}</p>
  <div class="bar"><button data-orient="h" class="${orient==='h'?'on':''}">Horizontal</button><button data-orient="v" class="${orient==='v'?'on':''}">Vertical</button>
  <button data-mode="count" class="${VS.mode==='count'?'on':''}">Count</button><button data-mode="pct" class="${VS.mode==='pct'?'on':''}">Percentage</button><span class="sp"></span><button data-csv="${k}">Download CSV</button></div>
  <div class="card">${body}<small>${total} ${c.unit} counted</small></div>
  <details class="card" style="margin-top:14px"><summary>About this chart</summary><p>${esc(c.about)}</p><p>Percentages are shares of the ${total} counted ${c.unit}. Figures describe collected records, not all events, and do not show how widely content spread or its effect on any election.</p></details>
  <details class="card" style="margin-top:14px"><summary>View data table</summary><table><thead><tr><th>Category</th><th>Count</th><th>Share</th></tr></thead><tbody>${d.map(([a,v])=>`<tr><td>${esc(a)}</td><td>${v}</td><td>${pct(v)}%</td></tr>`).join('')}</tbody></table></details>`;
}

/* ---------- policy analysis (eight steps) + agent section ---------- */
/* ---------- fiscal-note evidence (read from official documents) ---------- */
const FISCAL=[
 {law:'Washington SB 5152 (2023)',type:'B',kind:'Disclosure, civil enforcement',amt:0,label:'$0, no staff',url:'https://fnspublic.ofm.wa.gov/FNSPublicSearch/GetPDF?packageID=65851'},
 {law:'Colorado HB24-1147 (2024)',type:'B',kind:'Disclosure, civil enforcement',amt:0,label:'$0, "no appropriation is required"',url:'https://leg.colorado.gov/sites/default/files/documents/2024A/bills/fn/2024a_hb1147_f1.pdf'},
 {law:'Utah SB 131 (2024), original note',type:'Crim',kind:'Criminal penalties',amt:48100,label:'$48,100 a year, plus $13,100 one-time',url:'https://le.utah.gov/lfa/fnotes/2024/SB0131.fn.pdf'},
 {law:'New Mexico HB 182 (2024)',type:'Crim',kind:'Criminal penalties',amt:61500,label:'up to $61,500 in FY26, state and counties',url:'https://nmlegis.gov/sessions/24%20Regular/firs/HB0182.PDF'},
 {law:'Wisconsin AB 664 (2023)',type:'Agency',kind:'AI disclosure, agency enforcement',amt:233000,label:'$233,000 a year, 2 staff, plus $30,000 one-time',url:'https://docs.legis.wisconsin.gov/2023/related/fe/ab664/ab664_ethc.pdf'},
 {law:'California AB 2355 (2024)',type:'Agency',kind:'AI disclosure, agency enforcement',amt:630000,label:'$630,000 a year ($651,000 in year one)',url:'https://leginfo.legislature.ca.gov/faces/billAnalysisClient.xhtml?bill_id=202320240AB2355'},
 {law:'California AB 2655 (2024), platform duties',type:'Agency',kind:'Duties on online platforms',amt:1000000,label:'about $1 million a year ($1.4 million at peak)',url:'https://leginfo.legislature.ca.gov/faces/billAnalysisClient.xhtml?bill_id=202320240AB2655'}
];
const UNIT={perStaff:116500,setupPerStaff:15000};
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const SCEN=[['Small office','2 staff',2,'Monitors during the election season and posts corrections'],['Mid-size office','4 staff',4,'Monitors year-round, corrects within hours, refers cases'],['Large office','8 staff',8,'Adds weekend and election-week coverage and voter education']];
function projectionHtml(){
  const mx=SCEN[SCEN.length-1][2]*UNIT.perStaff;
  const bars=SCEN.map(s=>`<div class="fb"><div class="fl"><b>${s[0]}</b><small>${s[1]}. ${s[3]}.</small></div><div class="ft"><span class="ff Agency" style="width:${s[2]*UNIT.perStaff/mx*100}%"></span></div><div class="fn">${money(s[2]*UNIT.perStaff)} a year<br><small>plus ${money(s[2]*UNIT.setupPerStaff)} one-time</small></div></div>`).join('');
  return `<h3>Projected cost of each option</h3>
<p>These are my projections from the fiscal notes above, not official estimates. Annual state cost:</p>
<div class="scroll"><table><thead><tr><th>Option</th><th>Projected annual state cost</th><th>Basis</th></tr></thead><tbody>
<tr><td><b>A. Let Present Trends Continue</b></td><td>$0 directly</td><td>No new spending.</td></tr>
<tr><td><b>B. Disclosure Mandate</b></td><td>$0 if courts and private suits enforce it; ${money(233000)} to ${money(630000)} if an agency enforces it</td><td>Washington and Colorado notes; Wisconsin and California agency estimates.</td></tr>
<tr><td><b>C. Narrow Prohibition</b></td><td>About ${money(48100)} to ${money(61500)} for criminal penalties, plus lawsuit costs that could not be priced</td><td>Utah and New Mexico notes. No source prices the litigation.</td></tr>
<tr><td><b>D. Election-Office Response</b></td><td>${money(2*UNIT.perStaff)} to ${money(8*UNIT.perStaff)}, plus ${money(2*UNIT.setupPerStaff)} to ${money(8*UNIT.setupPerStaff)} one-time</td><td>Staffing model below (2 to 8 staff).</td></tr>
<tr><td><b>Recommended: B with D</b></td><td>About ${money(2*UNIT.perStaff)} to ${money(8*UNIT.perStaff)} a year, because B adds almost nothing if private suits enforce it</td><td>Option D drives the cost. If an agency must also enforce B, add up to ${money(630000)}.</td></tr>
</tbody></table></div>
<h3>Projected cost of the election-office response</h3>
<p>No fiscal note prices a monitoring program, so this is a staffing model. The unit cost comes from the Wisconsin Ethics Commission's estimate for AB 664 (November 2023): <b>${money(233000)} a year for 2 staff</b> in salaries and benefits, which is ${money(UNIT.perStaff)} per person, and about <b>${money(30000)} one-time</b> for space and equipment, which is about ${money(UNIT.setupPerStaff)} per person. The number of staff in each scenario is my assumption.</p>
<div class="fisc">${bars}</div>
<div class="calc"><label for="fte">Try your own: staff in the office</label><input id="fte" type="number" min="1" max="30" value="4" inputmode="numeric"><p id="fteOut" class="calcout">${money(4*UNIT.perStaff)} a year, plus ${money(4*UNIT.setupPerStaff)} one-time</p></div>
<p class="small">What the model leaves out: monitoring or AI-detection software, voter education, legal support and training, for which no official figure was found (a California analysis lists AI-detection software cost as "unknown"). Pay levels differ by state, and Wisconsin's figures are in 2023 dollars. California's agency estimates of ${money(630000)} and about ${money(1000000)} a year fall inside or near this range, which is a rough check but not a validation.</p>`;
}
function fiscalHtml(){
  const max=Math.max(...FISCAL.map(f=>f.amt));
  const bars=FISCAL.map(f=>`<div class="fb"><div class="fl"><a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.law)}</a><small>${esc(f.kind)}</small></div><div class="ft"><span class="ff ${f.type}" style="width:${f.amt/max*100}%"></span></div><div class="fn">${esc(f.label)}</div></div>`).join('');
  return `<h3>What official fiscal notes say about cost</h3>
<p>Fiscal notes are the cost estimates legislatures attach to a bill. The seven below were read in the original documents. They show that <b>cost depends on who enforces the law</b>: laws enforced by courts and private lawsuits cost the state close to nothing, while laws that give an agency the job of enforcing cost from tens of thousands to about a million dollars a year.</p>
<div class="fisc">${bars}</div>
<ul class="legend2"><li><i class="ff B"></i>Disclosure, civil enforcement</li><li><i class="ff Crim"></i>Criminal penalties (mostly jail costs)</li><li><i class="ff Agency"></i>An agency or the Attorney General must enforce</li></ul>
<p class="small">Texas SB 751 (2019) and Idaho H 664 (2024) also report no fiscal impact; Idaho's note was written by the bill's proponent. Oregon SB 1571, Michigan HB 5141 and HB 5144, Alabama HB 172 and New Hampshire HB 1432 call the cost "indeterminate" or "undetermined" and give no figure, and Florida HB 919's analysis says "likely insignificant." Some notes cover an earlier version of the bill, and amounts are for the state, not local governments. The California analyses were read through copies of the official documents.</p>
<h3>What could not be priced</h3>
<ul>
<li><b>Option C, lawsuits.</b> No source gives a dollar cost to a state of defending a prohibition. California's AB 2839 was blocked by a federal court in October 2024, and California's own analyses call the court cost "unknown," at about $1,000 per courtroom hour. A court later held the law unconstitutional (2025, after the period of this tracker).</li>
<li><b>Option D, election-office response.</b> No official figure was found for a monitoring and rapid-response program. Washington funded an "election information response center" in its 2022 budget, but no amount was found. The projection below is a staffing model, and the committee still needs its own fiscal estimate.</li></ul>
${projectionHtml()}`;
}
views.analysis=()=>{
  const nEn=enactedStates.length, nNo=STATES.length-nEn;
  const early=INC.filter(e=>e.year<2024), y24=INC.filter(e=>e.year>=2024);
  const dec24=y24.filter(e=>e.deceptive==='Yes').length, open24=y24.filter(e=>e.deceptive==='No').length;
  const nEnB=BILLS.filter(b=>b.outcome==='Enacted').length, enB24=BILLS.filter(b=>b.outcome==='Enacted'&&b.year===2024).length;
  const nFail=BILLS.filter(b=>b.outcome==='Failed'||b.outcome==='Vetoed').length;
  const ST=LEG.filter(l=>l.type==='Statute');
  const nDisc=ST.filter(l=>/Disclosure/.test(l.lawType||'')).length, nProh=ST.filter(l=>/Prohibition/.test(l.lawType||'')).length;
  const statuteStates=new Set(ST.map(l=>l.state)).size;
  const rating=(v)=>`<td><span class="pill ${v==='High'?'Enacted':v==='Low'?'Vetoed':'Pending'}">${v}</span></td>`;
  const row=(n,...r)=>`<tr><td><b>${n}</b></td>${r.map(rating).join('')}</tr>`;
  return `<h1>Policy Analysis: what should a state do about election deepfakes?</h1>
<p class="lede">This page turns the tracker into a decision product. It follows the eight steps of policy analysis in order. Numbers on this page are computed from the same records you can browse in the other tabs.</p>
<div class="steps" role="navigation" aria-label="Steps">${['Problem','Evidence','Alternatives','Criteria','Outcomes','Trade-offs','Decision','Story','Agent'].map((s,i)=>`<a href="#analysis" data-jump="${i<8?'s'+(i+1):'agent'}">${i<8?(i+1)+'. ':''}${s}</a>`).join('')}</div>

<section id="s1"><h2>1. Define the problem and name the audience</h2>
<p><b>Audience:</b> a legislative committee, and the staff who advise it, in a state that had no enacted election-deepfake law by the end of 2024 (${nNo} of ${STATES.length} jurisdictions in this tracker, including D.C.). The committee has a bill in front of it and has to decide whether to pass it, and in which form.</p>
<p><b>Problem:</b> AI tools make convincing fake audio, video and images of candidates cheap to produce, and a fake released shortly before a vote may be hard to correct in time. States have reacted fast (${nEnB} bills enacted in 2020–2024, ${enB24} of them in 2024 alone), but the laws differ widely, little is known about whether they work, and some regulate political speech. The committee needs to choose a design, not just decide whether to "do something."</p></section>

<section id="s2"><h2>2. Assemble the evidence</h2>
<p><b>Where the data came from.</b> Incidents: ${INC.filter(i=>i.dataset.startsWith('WIRED')).length} U.S. records from the WIRED AI Elections Project, plus ${INC.filter(i=>!i.dataset.startsWith('WIRED')).length} cases compiled by hand from news reports and fact-checks. Legislation: Public Citizen's tracker and NCSL's AI-in-elections tables, plus bill records checked against LegiScan, merged on state and bill number, with outcomes measured as of Dec. 31, 2024. The <a href="#about">About</a> page gives the full method and the coding rules for "deceptive intent. The <a href="#methodology">Methodology</a> page has the full write-up.</p>
<p><b>What they show.</b></p>
<ul>
<li><b>Incidents are few and mostly recent.</b> ${INC.length} U.S. incidents, only ${early.length} before 2024. The rise in 2024 reflects collection effort as well as real growth.</li>
<li><b>Most 2024 incidents were not secret fakes.</b> Of ${y24.length} incidents in 2024, ${dec24} were coded deceptive and ${open24} were openly disclosed as AI, satire or a demonstration.</li>
<li><b>Law spread quickly and unevenly.</b> ${nEn} states had an enacted law by the end of 2024. ${nFail} of the ${BILLS.length} bills tracked failed or were vetoed. Of the ${ST.length} statutes in the NCSL table (${statuteStates} states), ${nDisc} include disclosure and ${nProh} include a prohibition (a few do both).</li>
<li><b>No outcome data.</b> The records do not show whether any law deterred anyone, was enforced, or changed what voters believed.</li></ul>
<div class="mini"><h3>Bill outcomes, 2020–2024</h3>${hbars(count(BILLS,e=>e.outcome),BILLS.length,'count')}</div>
<p class="small">Charts and data tables for every figure are on the <a href="#visualizations">Visualizations</a> page.</p></section>

<section id="s3"><h2>3. Construct the alternatives</h2>
<div class="alts">
<article class="card"><h3>A. Let Present Trends Continue</h3>
<p><b>What it does.</b> The state passes nothing new. Deceptive fakes are handled, if at all, under existing defamation, fraud and election-interference law, by platform rules, and by the press and fact-checkers.</p>
<p><b>Pros.</b> No cost and no new legal risk. It avoids hasty drafting while little is known about what works, and it leaves political speech untouched.</p>
<p><b>Cons.</b> Existing laws were not written for synthetic media and may not fit. Nothing changes for a late fake that goes viral, and the state falls behind the ${nEn} states that have already acted.</p></article>
<article class="card"><h3>B. Disclosure Mandate</h3>
<p><b>What it does.</b> Requires a clear label on synthetic political media depicting a candidate, in a set window before an election, with a defense for satire and parody. Candidates or officials can seek an injunction or damages in court. This is the most common design in the NCSL table (${nDisc} of ${ST.length} statutes).</p>
<p><b>Pros.</b> It is more likely to survive a First Amendment challenge than a ban, because it adds information instead of removing speech. It is familiar to legislators and has many models to copy.</p>
<p><b>Cons.</b> It does nothing against a creator who ignores the law, and it is hard to enforce against anonymous or out-of-state posters. Labels can be stripped when content is reshared. In 2024, ${open24} of ${y24.length} incidents were already disclosed, so the rule reaches many people who were not trying to deceive.</p></article>
<article class="card"><h3>C. Narrow Prohibition</h3>
<p><b>What it does.</b> Bans distributing materially deceptive synthetic media of a candidate, with intent to injure the candidate or deceive voters, in a short window before an election. Remedies are civil, with limited criminal penalties.</p>
<p><b>Pros.</b> It sends the strongest signal and targets the worst cases directly. A court can order a takedown, which a label cannot do.</p>
<p><b>Cons.</b> It restricts political speech, so it is the option most open to a constitutional challenge and to chilling satire. It also depends on proving intent and "material deception," which is slow in the days that matter most. Only ${nProh} of ${ST.length} statutes in the NCSL table include a prohibition.</p></article>
<article class="card"><h3>D. Election-Office Response</h3>
<p><b>What it does.</b> Funds the state's election office to monitor for election deepfakes, publish quick corrections, refer serious cases to law enforcement or the courts, and run voter education. State-funded campaign communications would have to label or provide provenance for synthetic media. It places no new restriction on private speech.</p>
<p><b>Pros.</b> It can answer a late fake within hours, when a court cannot. It carries little legal risk and helps even when the creator cannot be found.</p>
<p><b>Cons.</b> It needs ongoing money and trained staff, and its corrections only work if voters trust the office. It cannot stop a fake from being made or posted.</p>
<p><b>How it would be funded.</b> The most direct route is a recurring line item in the general fund for the chief election office, since monitoring and rapid response are year-round work and not a one-time cost. A one-time appropriation can cover setup, such as monitoring tools, staff training and a voter-education campaign. Federal election-security grants may offset some of this, but they are not guaranteed. The tracker's own data have no budgets, and no official figure for a program like this was found in the fiscal notes reviewed in step 5. The committee should ask its fiscal office for an estimate before voting, sized to the state's number of elections and election staff.</p></article></div>
<p class="small">B and D can be combined. C is shown on its own because it is the most legally exposed.</p></section>

<section id="s4"><h2>4. Select the criteria</h2>
<ol>
<li><b>Effectiveness:</b> does it reduce harm from deceptive fakes that voters would otherwise believe?</li>
<li><b>Legal durability:</b> is it likely to survive a First Amendment challenge?</li>
<li><b>Enforceability:</b> can it be applied fast enough to matter, and against anonymous or out-of-state posters?</li>
<li><b>Cost to the state:</b> administrative and litigation cost.</li>
<li><b>Protection of legitimate speech:</b> does it spare satire, parody and disclosed AI use?</li></ol>
<p>These are weighted equally here because the committee has not told us otherwise. Step 6 shows what changes if it does.</p></section>

<section id="s5"><h2>5. Project the outcomes of each alternative</h2>
<p>These are structured judgments from the evidence in step 2 and general knowledge of the law, not forecasts. No source measures the effect of any option, so ratings are ordinal and uncertain.</p>
<div class="scroll"><table><thead><tr><th>Alternative</th><th>Effectiveness</th><th>Legal durability</th><th>Enforceability</th><th>Low cost</th><th>Protects speech</th></tr></thead><tbody>
${row('A. Let Present Trends Continue','Low','High','Medium','High','High')}
${row('B. Disclosure Mandate','Medium','Medium','Medium','Medium','Medium')}
${row('C. Narrow Prohibition','Medium','Low','Low','Low','Low')}
${row('D. Election-Office Response','Medium','High','Medium','Medium','High')}
</tbody></table></div>
<p class="small">The low-cost column is checked against the fiscal notes below. It remains a judgment, not a measured cost.</p>
${fiscalHtml()}
</section>

<section id="s6"><h2>6. Confront the trade-offs</h2>
<ul>
<li><b>Deterrence versus speech.</b> C is the strongest signal to bad actors and the most likely to be struck down or to chill satire. A and D protect speech but do not punish anyone.</li>
<li><b>Speed versus accuracy.</b> The damage from a late fake happens in days. Court injunctions in B and C can be too slow, while an election office in D can respond the same day.</li>
<li><b>Symbolism versus effect.</b> ${nEn} states have laws on the books, but with no enforcement data the committee cannot tell whether those laws do anything. Passing a law is visible. Funding an office is less so.</li>
<li><b>If weights change.</b> A committee that weights deterrence heavily would lean toward B with strong remedies. A committee that weights legal durability heavily would lean toward D.</li></ul></section>

<section id="s7"><h2>7. Decide, and say what the analysis cannot answer</h2>
<p><b>Recommendation:</b> adopt B with D. Pass a narrowly drafted disclosure requirement (candidate depicted, window before the election, explicit satire and parody exemption, civil remedies including injunction) and fund election-office monitoring and rapid response. Do not adopt a standalone prohibition. Include a reporting requirement and a sunset or review date so the state learns whether the law is used.</p>
<h3>What the recommendation would look like</h3>
<p>A campaign or other poster who shares synthetic media of a candidate inside the window must put a clear AI note on the post itself. Satire and parody are exempt, and the election office answers the same day.</p>
<div class="reco">
 <div class="post">
  <div class="ph"><i class="av"></i><span><b>@example_account</b><small>Posted 6 days before the election</small></span></div>
  <div class="vid"><span>Synthetic video of "Candidate A"</span><i class="n">1</i></div>
  <div class="ainote"><i class="n">2</i><b>AI note:</b> This video was created or altered with AI and is not a real recording.</div>
  <div class="pf">Reshare &nbsp;·&nbsp; Reply &nbsp;·&nbsp; Report</div>
 </div>
 <ol class="rules">
  <li><b>It depicts a real candidate.</b> The rule covers synthetic audio, video and images of a candidate, and nothing else.</li>
  <li><b>The post carries the AI note.</b> A clear label is required on the post, not buried in a link, and it must stay when the post is shared.</li>
  <li><b>Satire and parody are exempt.</b> A clearly labeled joke is not taken down; it only needs the same label.</li>
  <li><b>The candidate can go to court.</b> A candidate can ask a court for an injunction or damages if the note is missing.</li>
  <li><b>The election office responds.</b> It monitors, posts a correction the same day, and refers serious cases.</li>
 </ol>
</div>
<div class="tl" role="img" aria-label="Timeline: a fixed window before election day, with the label rule, the court route and the office response in force, then election day, then a report and review date">
 <div class="tlbar"><span class="win">Fixed window before the election (length set in the law)</span><span class="eday">Election day</span><span class="aft">Report and review date</span></div>
 <div class="tlrow"><span>AI note required on synthetic media of candidates. Candidate can seek an injunction. Office posts same-day corrections.</span><span></span><span>State learns whether the law was used.</span></div>
</div>

<p><b>What this analysis cannot answer:</b></p>
<ul>
<li>What option D would cost. No official figure for a monitoring program was found, and no source prices the lawsuits that a prohibition can bring.</li>
<li>How many incidents were missed. Pre-2024 coverage is thin and the totals are not a census.</li>
<li>What happened after Dec. 31, 2024. Later laws, rulings and elections are out of scope.</li>
</ul></section>

<section id="s8"><h2>8. Tell the story to the audience</h2>
<p>Picture the committee's position. ${nEn} states have already passed election-deepfake laws, ${enB24} of the ${nEnB} enacted bills in 2020–2024 passed in 2024 alone, and ${nFail} of the ${BILLS.length} bills tracked failed or were vetoed. Passing a law has become the expected response. The record does not say whether it works.</p>
<p>What the record does show is that the problem is narrower than the debate suggests. Of the ${y24.length} incidents in 2024, ${dec24} were secret fakes meant to mislead. The other ${open24} were open uses of AI: labeled ads, satire and demonstrations. A rule that bans or labels all synthetic political media would reach many cases that were never trying to fool anyone, and could miss the ones that are.</p>
<p>So the recommendation is deliberately modest. Require a clear label on synthetic media of a candidate in the weeks before an election, protect satire and parody, and give candidates a fast way to go to court. Pair that with funding for the election office, because the harm from a late fake is done within days and only an office that can respond the same day can answer it. Skip the flat ban: it is the option most likely to be challenged in court and the most likely to chill ordinary political speech. Finally, require a report and set a review date, so that in a few years the state knows what the law did instead of guessing.</p>
<p class="small">The <a href="#overview">map</a> shows where each state stands, and each state page lists its bills with links to the official record.</p></section>

<section id="agent"><h2>The agent: what it did, and where it fell short</h2>
<p><b>Steps given to the agent (Claude).</b> Step 2 (cleaning and merging the legislation sources, checking them against LegiScan, and computing the counts), and building this site. The framing of the problem, the choice of audience and the final recommendation were reviewed and decided by the author.</p>
<p><b>One concrete example.</b> The agent looked up every tracked bill in LegiScan to fill in official titles. ${EXCL.length} of the Public Citizen records came back with titles that had nothing to do with election deepfakes, such as ${EXCL.slice(0,2).map(l=>esc(l.state+' '+l.bill)).join(' and ')}. Its limit is that it could see that the titles did not match but could not tell whether Public Citizen listed the wrong bill or the agent's lookup found the wrong one, since several were introduced late in 2024 for the 2025 session.</p>
<p><b>What was checked, and what happened next.</b> The mismatches were flagged and taken out of every count. They stay in the data file with a note so that they can be checked by hand against the source. The agent also added ${LEG.filter(l=>l.source==='LegiScan').length} election-deepfake bills the two trackers had missed, including an enacted Michigan disclosure bill (HB 5141), chosen from keyword searches and read one by one. A second check: ${enactedStates.length} states have an enacted law while the NCSL statute table lists ${new Set(LEG.filter(l=>l.type==='Statute').map(l=>l.state)).size}. The difference is Massachusetts, where only Public Citizen lists the enacted bill (H 5100, Nov. 2024). Later, several research agents searched for the official fiscal notes on the enacted laws. They reported only amounts they had read in the original documents. Some documents could not be found or opened (New York, Massachusetts and Hawaii), so those laws are left out, and the cost ratings in step 5 remain judgments checked against these notes.</p>
</section>`;
};

views.about=()=>`<h1>About the collection</h1>
<p class="lede">This site tracks U.S. election-related deepfakes and cheapfakes and the state laws written in response, for 2020–2024.</p>
<h2>Sources</h2><ul>
<li><b>Incidents:</b> ${INC.filter(i=>i.dataset.startsWith('WIRED')).length} U.S. records from the WIRED AI Elections Project "Election Deepfakes Dataset" (2024 elections).</li>
<li><b>Incidents:</b> ${INC.filter(i=>!i.dataset.startsWith('WIRED')).length} further U.S. cases compiled by hand from news reports and fact-checks. Each links to its source.</li>
<li><b>Legislation:</b> <a href="https://www.citizen.org/article/tracker-legislation-on-deepfakes-in-elections/" target="_blank" rel="noopener noreferrer">Public Citizen, Tracker: Legislation on Deepfakes in Elections</a>.</li>
<li><b>Legislation:</b> <a href="https://legiscan.com/" target="_blank" rel="noopener noreferrer">LegiScan</a>, used to fill in official titles and summaries for tracked bills and to add election-deepfake bills the other two sources missed (${LEG.filter(l=>l.source==='LegiScan').length} bills, 2020–2024, chosen by hand from keyword searches).</li>
<li><b>Legislation:</b> <a href="https://www.ncsl.org/elections-and-campaigns/artificial-intelligence-ai-in-elections-and-campaigns" target="_blank" rel="noopener noreferrer">NCSL, Artificial Intelligence in Elections and Campaigns</a>.</li></ul>
<h2>Method and limits</h2><p>The full method, coding rules and limits are on the <a href="#methodology">Methodology</a> page and in <a href="https://github.com/salwa-naveed/deepfake_election/blob/main/methodology.md" target="_blank" rel="noopener noreferrer">methodology.md on GitHub</a>.</p><ul>
<li><b>Scope:</b> United States only. Incidents are limited to 2020–2024. Legislation shows actions through Dec. 31, 2024; the map and state pages also show two pre-2020 laws (California and Texas, 2019).</li>
<li><b>As-of rule:</b> The sources are updated into 2026. Outcomes here use only actions dated 2024 or earlier, so a law enacted in 2025 is not shown as enacted. Bills with no action by 2024 are excluded.</li>
<li><b>Excluded records:</b> ${EXCL.length} bills listed by Public Citizen were removed from every count because their official title in LegiScan has nothing to do with election deepfakes (for example ${EXCL.slice(0,3).map(l=>esc(l.state+' '+l.bill)).join(', ')}). Most are bills introduced in late 2024 for the 2025 session, so the source may have linked the wrong bill. Their rows are listed in <code>data/data.js</code> with a <code>review</code> note. Check them against the source before adding any back.</li>
<li><b>Merging:</b> A bill listed by both Public Citizen and NCSL is merged into one record (matched on state and bill number). Public Citizen's status text takes priority.</li>
<li><b>Framework labels:</b> Each incident is labeled Deceptive, Disclosed or Unclear from its deceptive-intent code. Each bill gets an option label (B Disclosure, C Prohibition, B + C, D Study or other, E Unlabeled) from keywords in its official title and summary; statutes use NCSL's type. Bills whose title and summary mention neither (or that LegiScan could not match) are labeled E (Unlabeled).</li>
<li><b>LegiScan outcomes:</b> A bill added from LegiScan counts as Enacted or Vetoed if LegiScan says so, and otherwise as Failed, because every session in scope had ended by the end of 2024.</li>
<li><b>Outcomes:</b> Derived from status text: Enacted, Vetoed, Failed, Passed (including bills folded into a passed bill), or Pending.</li>
<li><b>Incidents are thin before 2024:</b> only a handful of U.S. cases from 2020–2023 were found. Treat them as notable examples, not a count.</li>
<li>Incident "deceptive intent" for compiled cases is our reading of the reporting; "Unclear" is used where intent was not established.</li></ul>
<h2 id="deception">Codebook: what determines deceptive intent</h2>
<p>"Deceptive intent" records whether the person or group who made or shared the media meant to make viewers believe something false. It is about the <b>creator's apparent intent</b>, not whether the media is fake: authentic footage can be deceptive when edited or framed to mislead, and AI media can be harmless when it is labeled. It is a judgment from public reporting, not a legal finding, and it does not use any state statute's definition of "materially deceptive."</p>
<div class="scroll"><table><thead><tr><th>Value</th><th>Assign when</th><th>Examples in this collection</th></tr></thead><tbody>
<tr><td><span class="pill Yes">Yes</span></td><td>The media was presented as genuine (or in a way a reasonable viewer would take as genuine) <b>and</b> at least one sign of intent to mislead is documented: a fact-checker or reporting says it was fabricated or edited to change its meaning; the source was hidden or impersonated; or it was released at a time that limits correction, such as just before a vote.</td><td>Biden New Hampshire robocall; Vallas audio posted the night before the Chicago election; the fake Warren clip.</td></tr>
<tr><td><span class="pill No">No</span></td><td>The creator disclosed the media as AI-made, satire, parody or a demonstration, either on the media itself (label, disclaimer, watermark) or openly when it was released.</td><td>RNC ad labeled "Built entirely with AI imagery"; the Arizona Agenda's Kari Lake demonstration, made to show how easy deepfakes are.</td></tr>
<tr><td><span class="pill">Unclear</span></td><td>Intent cannot be established from the sources: the creator says it was a demonstration but copies spread as real; the creator denies manipulating it; the creator admitted a prank only after it spread; or the authenticity itself is unresolved.</td><td>Midjourney Trump arrest images; the Biden clip Twitter labeled "manipulated media" (the poster said it was only shortened); the Clinton-endorses-DeSantis video (shared, then admitted manipulated).</td></tr></tbody></table></div>
<h3>Signals checked, in order</h3>
<ol>
<li><b>Disclosure:</b> Is there a label, disclaimer, watermark or on-record statement that it is AI, satire or a demonstration?</li>
<li><b>Presentation:</b> Was it framed as real footage or a real statement (news logo, captioned as a quote, no hint of parody)?</li>
<li><b>Fact-check verdict:</b> Did a fact-checker or news outlet find it fabricated or edited to change meaning?</li>
<li><b>Concealment:</b> Was the source hidden, impersonated, or a newly created account?</li>
<li><b>Timing and target:</b> Was it timed near a vote, or aimed at voters or a candidate in a way that limits response?</li>
<li><b>Creator statement:</b> Did the creator claim, deny or admit anything, and when? An admission after spreading does not count as disclosure.</li></ol>
<ul>
<li>Disclosure alone gives <b>No</b>. A label that is hidden, tiny or removed when reshared does not, so such cases default to <b>Unclear</b> unless reporting shows deliberate removal.</li>
<li>If signals conflict, the entry is marked <b>Unclear</b> and the Notes field says why.</li>
<li><b>Who coded it:</b> WIRED's records use WIRED's own "Deceptive intent?" label, applied as published. WIRED's criteria are not published alongside the data, and some of its labels may not match the rules above. For example, WIRED marks the deepfake porn of Rep. Ocasio-Cortez as "No"; we have not changed it, but it is worth checking. The other records were coded by this project using the rules above, by one reviewer working from the cited sources, so they are not double-coded and have no inter-coder reliability check. Treat them as a starting point and check the source links before relying on any label.</li></ul>
<h2>Codebook</h2>
<div class="scroll"><table><thead><tr><th>Field</th><th>Applies to</th><th>Meaning</th></tr></thead><tbody>
<tr><td>category</td><td>Incident</td><td>Purpose of the use (Campaigning, Sow discord/confusion, Voting misinformation, and others).</td></tr>
<tr><td>deceptive</td><td>Incident</td><td>Whether the use was intended to deceive.</td></tr>
<tr><td>method</td><td>Incident</td><td>How the media was made (AI voice clone, edited video, stage actors, and so on).</td></tr>
<tr><td>cost</td><td>Incident</td><td>Estimated cost to produce the cheapfake equivalent (WIRED).</td></tr>
<tr><td>outcome</td><td>Legislation</td><td>Derived outcome as of Dec. 31, 2024.</td></tr>
<tr><td>design</td><td>Legislation</td><td>Framework option: Disclosure (B), Prohibition (C), both, Study or other (D), or Not classified (E).</td></tr>
<tr><td>framework</td><td>Incident</td><td>Deceptive, Disclosed or Unclear, from the deceptive-intent code.</td></tr>
<tr><td>lawType</td><td>Statute</td><td>Disclosure or Prohibition (NCSL).</td></tr>
<tr><td>penalties</td><td>Statute</td><td>Civil, criminal, or both (NCSL).</td></tr></tbody></table></div>`;

views.methodology=()=>`<h1>Methodology</h1>
<p class="lede">Where the data came from, how records were merged and labeled, and what the numbers can and cannot show. The Markdown version is <a href="https://github.com/salwa-naveed/deepfake_election/blob/main/methodology.md" target="_blank" rel="noopener noreferrer">methodology.md on GitHub</a>.</p>
<h2>Scope</h2><ul>
<li>United States only. Incidents: 2020 to 2024.</li>
<li>Legislation: actions through Dec. 31, 2024. The map and state pages also show two older laws (California and Texas, 2019).</li>
<li>The sources are updated into 2026. Outcomes here use only actions dated 2024 or earlier, so a law enacted in 2025 is not shown as enacted. Bills with no action by 2024 are excluded.</li></ul>
<h2>Sources</h2>
<div class="scroll"><table><thead><tr><th>Data</th><th>Source</th><th>Records</th></tr></thead><tbody>
<tr><td>Incidents</td><td>WIRED AI Elections Project, "Election Deepfakes Dataset" (2024 elections)</td><td>${INC.filter(i=>i.dataset.startsWith('WIRED')).length} U.S. records</td></tr>
<tr><td>Incidents</td><td>Compiled by hand from news reports and fact-checks, each linked to its source</td><td>${INC.filter(i=>!i.dataset.startsWith('WIRED')).length} cases</td></tr>
<tr><td>Legislation</td><td><a href="https://www.citizen.org/article/tracker-legislation-on-deepfakes-in-elections/" target="_blank" rel="noopener noreferrer">Public Citizen, Tracker: Legislation on Deepfakes in Elections</a></td><td>Main bill list</td></tr>
<tr><td>Legislation</td><td><a href="https://www.ncsl.org/elections-and-campaigns/artificial-intelligence-ai-in-elections-and-campaigns" target="_blank" rel="noopener noreferrer">NCSL, Artificial Intelligence in Elections and Campaigns</a></td><td>Statute table (type, penalties)</td></tr>
<tr><td>Legislation</td><td><a href="https://legiscan.com/" target="_blank" rel="noopener noreferrer">LegiScan</a></td><td>Official titles and summaries; ${LEG.filter(l=>l.source==='LegiScan').length} added bills the other two sources missed, chosen by hand from keyword searches</td></tr></tbody></table></div>
<p>The legislation file holds ${LEG.length+EXCL.length} records. ${EXCL.length} were excluded, leaving ${LEG.length} in the counts.</p>
<h2>How records were built</h2><ol>
<li><b>Merging.</b> A bill listed by both Public Citizen and NCSL is merged into one record, matched on state and bill number. Public Citizen's status text takes priority.</li>
<li><b>Outcomes.</b> Derived from status text: Enacted, Vetoed, Failed, Passed (including bills folded into a passed bill), or Pending. A bill added from LegiScan counts as Enacted or Vetoed if LegiScan says so, and otherwise as Failed, because every session in scope had ended by the end of 2024.</li>
<li><b>Excluded records.</b> ${EXCL.length} bills listed by Public Citizen were removed from every count because their official LegiScan title has nothing to do with election deepfakes. Most are bills introduced in late 2024 for the 2025 session, so the source may have linked the wrong bill. Their rows stay in <code>data/data.js</code> with a <code>review</code> note. Check them against the source before adding any back.</li>
<li><b>Framework labels for bills.</b> Each bill gets an option label from keywords in its official title and summary: B Disclosure, C Prohibition, B + C, D Study or other, or E Unlabeled. Bills whose title and summary mention neither, or that LegiScan could not match, are labeled E. Statutes use NCSL's type.</li>
<li><b>Framework labels for incidents.</b> Each incident is labeled Deceptive, Disclosed or Unclear from its deceptive-intent code.</li></ol>
<h2>Coding deceptive intent</h2>
<p>The rules and examples for the Yes, No and Unclear codes, the order of signals checked, and the tie-break rules are in the <a href="#about">About page codebook</a>.</p>
<h2>Who coded what</h2><ul>
<li>WIRED's records use WIRED's own "Deceptive intent?" label, applied as published. WIRED's criteria are not published alongside the data, and some labels may not match our rules. For example, WIRED marks the deepfake porn of Rep. Ocasio-Cortez as "No." It was not changed, but it is worth checking.</li>
<li>The other records were coded by this project by one reviewer working from the cited sources. They are not double-coded and have no inter-coder reliability check. Treat the labels as a starting point and check the source links before relying on any of them.</li></ul>
<h2>Limits and misuse</h2><ul>
<li><b>Counts are collected records, not a complete count</b> of election deepfakes or laws. Inclusion does not establish that media is fake.</li>
<li><b>Incidents are thin before 2024.</b> Only a handful of U.S. cases from 2020 to 2023 were found, and 2024 is dominated by the WIRED project. The rise over time reflects collection effort as well as real growth.</li>
<li><b>Do not read the charts as effect.</b> The data does not show how widely content spread or whether it changed any election.</li>
<li><b>Do not read a law label as strength.</b> Disclosure or Prohibition describes a law's design, not how well it works, how it is enforced, or whether it would survive a First Amendment challenge.</li>
<li><b>Do not rank states by raw bill counts.</b> Bills can be duplicated across sessions or folded into other bills, and a state with one strong law can have fewer records than a state with many failed ones.</li>
<li><b>Outcomes are a snapshot.</b> A bill still pending at the end of 2024 may have been decided later, and laws since struck down or repealed are not tracked here.</li>
<li><b>Labels are judgments.</b> Bill labels come from keywords in titles and summaries, and incident intent labels are one reviewer's reading of the reporting. Check the cited sources before using any label.</li></ul>`;

/* ---------- router ---------- */
function csv(rows,head){const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';return [head.map(q).join(','),...rows.map(r=>r.map(q).join(','))].join('\n')}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const TITLES={overview:'U.S. Election Deepfakes Tracker',incidents:'Incidents',legislation:'Legislation',visualizations:'Visualizations',analysis:'Policy Analysis',methodology:'Methodology',about:'About',state:'State'};
function render(){
  clearInterval(carTimer);
  const h=location.hash.slice(1)||'overview';const [pathPart,qs]=h.split('?');
  const [route,arg]=pathPart.split('/');
  const r=views[route]?route:'overview';
  const param=r==='state'?decodeURIComponent(arg||''):new URLSearchParams(qs||'').get('chart');
  $('#app').innerHTML=views[r](param);
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.r===r||(r==='state'&&a.dataset.r==='visualizations')));
  $('#nav').classList.remove('open');
  if(r==='incidents')incList();
  if(r==='legislation')legList();
  if(r==='overview'||(r==='visualizations'&&!param))wireMap();
  if(r==='overview')carTimer=setInterval(()=>{carIdx++;const c=$('#car');if(c)c.innerHTML=carHtml()},7000);
  window.scrollTo(0,0);
  document.title=(r==='state'?param:TITLES[r])+' | U.S. Election Deepfakes Tracker';
}
window.addEventListener('hashchange',render);
$('#menuBtn').onclick=()=>$('#nav').classList.toggle('open');

document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='iq'){IS.q=t.value;IS.page=1;incList()}
  if(t.id==='lq'){LS.q=t.value;LS.page=1;legList()}
  if(t.id==='fte'){const n=Math.max(0,Math.min(30,Math.floor(+t.value)||0));const o=$('#fteOut');if(o)o.textContent=n?`${money(n*UNIT.perStaff)} a year, plus ${money(n*UNIT.setupPerStaff)} one-time`:'Enter a number of staff.'}
});
document.addEventListener('change',e=>{
  const t=e.target,m={iy:'year',ik:'category',id:'deceptive',is:'sort'};
  if(m[t.id]){IS[m[t.id]]=t.value;IS.page=1;incList()}
  const l={ls:'state',lo:'outcome',lsrc:'source',lt:'type',ld:'design'};
  if(l[t.id]){LS[l[t.id]]=t.value;LS.page=1;legList()}
});
document.addEventListener('click',e=>{
  const j=e.target.closest('[data-jump]');if(j){e.preventDefault();const el=document.getElementById(j.dataset.jump);if(el)el.scrollIntoView({behavior:'smooth'});return}
  const t=e.target.closest('button,th');if(!t)return;
  const D=t.dataset;
  if(D.open)openInc(D.open);
  if(D.leg!=null&&D.leg!=='')openLeg(+D.leg);
  if(D.staterec!=null&&D.staterec!=='')openLegRec(+D.staterec);
  if('close' in D)$('#dlg').close();
  if(D.car){carIdx=(carIdx+ +D.car+FEAT.length)%FEAT.length;$('#car').innerHTML=carHtml()}
  if(t.id==='ip'){IS.page--;incList()}if(t.id==='in'){IS.page++;incList()}
  if(t.id==='lp'){LS.page--;legList()}if(t.id==='ln'){LS.page++;legList()}
  if(t.id==='iclear'){Object.assign(IS,{q:'',year:'',category:'',deceptive:'',page:1});render()}
  if(t.id==='lclear'){Object.assign(LS,{q:'',state:'',outcome:'',source:'',type:'',design:'',page:1});render()}
  if(D.sort){LS.dir=LS.sort===D.sort?-LS.dir:1;LS.sort=D.sort;legList()}
  if(D.mode){VS.mode=D.mode;render()}
  if(D.orient){VS.orient=D.orient;render()}
  if(D.csv){const c=CHARTS[D.csv];download(D.csv+'.csv',csv(c.data(),['category','count']))}
  if(t.id==='lcsv')download('legislation.csv',csv(window.__legRows.map(l=>[l.state,l.bill,l.title||'',l.design,l.outcome,l.status,l.year,l.source,l.url]),['state','bill','title','design','outcome','status','year','source','url']));
});
$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')e.target.close()});
render();
})();
