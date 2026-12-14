const D=document,R=D.documentElement,T=new WeakMap(),Q=(s,p=D)=>p.querySelector(s),QA=(s,p=D)=>[...p.querySelectorAll(s)];
const A=(e,k,v)=>e.setAttribute(k,v),on=(e,ev,f)=>e?.addEventListener(ev,f),C=(e,s)=>e.target.closest?.(s);
const L=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};

on(D,'keydown',e=>{if(/^(Tab|Arrow(Left|Right)|Home|End)$/.test(e.key))R.dataset.inputMode='keyboard'});
on(D,'pointerdown',()=>{R.dataset.inputMode='pointer'});

async function cp(s){
  if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(s);return}catch{}}
  const t=D.createElement('textarea');t.value=s;t.readOnly=1;t.style.cssText='position:fixed;top:-999px;opacity:0';
  D.body.appendChild(t);t.select();D.execCommand('copy');t.remove();
}

const TS='[role="tab"][data-tab-target]';
function setTab(g,k,p=1,f=0){
  const ts=QA(TS,g),onT=ts.find(t=>t.dataset.tabTarget===k);
  if(!onT)return;
  for(const t of ts){const a=t===onT;A(t,'aria-selected',a);t.tabIndex=a?0:-1}
  for(const n of QA('[role="tabpanel"]',g))n.hidden=n.dataset.tabPanel!==k;
  if(f)onT.focus();
  if(p)L('cinema-tool',k);
}

on(D,'click',async e=>{
  const c=C(e,'button[data-copy-text]');
  if(c){
    const d=c.dataset;
    await cp(d.copyText||'');
    const l=Q('.copy-btn-label',c),s=D.getElementById('copy-status');
    if(l){d.origLabel||=l.textContent;l.textContent='Copied'}
    d.copied='true';
    if(s){s.textContent='';void s.offsetWidth;s.textContent=`Copied ${d.copyLabel||'selected'} prompt to clipboard`}
    clearTimeout(T.get(c));
    T.set(c,setTimeout(()=>{delete d.copied;if(l&&d.origLabel)l.textContent=d.origLabel},1800));
    return;
  }
  const t=C(e,`[data-tabs] ${TS}`);
  if(t){setTab(t.closest('[data-tabs]'),t.dataset.tabTarget);return}
  if(C(e,'[data-theme-toggle]')){const n=thm()==='light'?'dark':'light';R.dataset.theme=n;L('cinema-theme',n);sync(n)}
});

on(D,'keydown',e=>{
  const t=C(e,`[data-tabs] [role="tablist"] ${TS}`);
  if(!t)return;
  const g=t.closest('[data-tabs]'),ts=QA(TS,g),i=ts.indexOf(t);
  const k={ArrowRight:(i+1)%ts.length,ArrowLeft:(i-1+ts.length)%ts.length,Home:0,End:ts.length-1}[e.key];
  if(k!=null){e.preventDefault();setTab(g,ts[k].dataset.tabTarget,1,1)}
});

const saved=L('cinema-tool');
if(saved)for(const g of QA('[data-tabs]'))setTab(g,saved,0);

for(const root of QA('[data-filter-root]')){
  const df=(x,a)=>(a?QA:Q)(`[data-filter-${x}]`,root),inp=df('input'),cnt=df('count'),emp=df('empty');
  const clr=df('clear'),its=df('item',1),chips=df('chip',1),grps=QA('.glossary-group',root),lets=QA('.glossary-letter',root);
  const noun=cnt?.textContent.trim().split(/\s+/).pop()||'items';
  let cat='all';
  const run=()=>{
    const toks=(inp?.value||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
    let n=0;
    for(const it of its){
      const d=it.dataset,ok=(cat==='all'||d.filterCategory===cat)&&toks.every(k=>(d.filterText||it.textContent||'').toLowerCase().includes(k));
      it.hidden=!ok;if(ok)n++;
    }
    if(cnt)cnt.textContent=`Showing ${n} of ${its.length} ${noun}`;
    if(emp)emp.hidden=n>0;
    for(const g of grps){
      const v=!!Q('[data-filter-item]:not([hidden])',g),a=lets.find(x=>x.getAttribute('href')===`#${g.id}`);
      g.hidden=!v;if(a)v?a.removeAttribute('aria-disabled'):A(a,'aria-disabled','true');
    }
  };
  on(inp,'input',run);
  for(const c of chips)on(c,'click',()=>{cat=c.dataset.filterChip||'all';for(const x of chips)A(x,'aria-pressed',x===c);run()});
  on(clr,'click',()=>{if(inp)inp.value='';cat='all';for(const x of chips)A(x,'aria-pressed',x.dataset.filterChip==='all');run();inp?.focus()});
  for(const a of lets)on(a,'click',e=>{if(a.getAttribute('aria-disabled')==='true')e.preventDefault()});
}

const thm=()=>/^(light|dark)$/.test(R.dataset.theme)?R.dataset.theme:(matchMedia?.('(prefers-color-scheme: light)').matches?'light':'dark');
const sync=t=>{for(const b of QA('[data-theme-toggle]')){A(b,'aria-pressed',t==='light');A(b,'aria-label',`Switch to ${t==='light'?'dark':'light'} theme`)}};
sync(thm());
