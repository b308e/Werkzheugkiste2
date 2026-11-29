/* Ringrechner – Werkzeug für die Werkzeugkiste.
   Läuft in einem Shadow DOM, damit Styles und IDs nicht mit der Hülle (core/app.js) kollidieren.
   Farben kommen aus den Variablen des Werkzeugkiste-Designs (theme.css) und folgen so dem Hell/Dunkel-Schalter. */
(()=>{
const SCORES=[10,9,8,7,6,5,4,3,2,1,0,'X'];
const KEY='rechner.werkzeugkiste.ring';

const STYLE=`
:host{display:block;height:100%;color:var(--text);
  --danger-soft:color-mix(in srgb,var(--danger) 12%,var(--surface));
  --danger-border:color-mix(in srgb,var(--danger) 35%,var(--border))}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;margin:0;padding:0}
.rr{display:flex;flex-direction:column;gap:10px;padding-bottom:12px}
.stats{display:flex;justify-content:space-around;gap:8px;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:12px 8px;box-shadow:var(--shadow)}
.stat{display:flex;flex-direction:column;align-items:center;flex:1;min-width:0}
.sv{font-size:1.55rem;font-weight:700;line-height:1.1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.sl{font-size:.7rem;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-top:2px}
.ctrl{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.b{min-height:44px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:var(--shadow);cursor:pointer;padding:0 8px}
.b:active{transform:scale(.96)}
.b.danger{background:var(--danger-soft);color:var(--danger);border-color:var(--danger-border)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tile{position:relative;min-height:88px;background:var(--surface);border:1px solid var(--border);border-radius:14px;box-shadow:var(--shadow);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;user-select:none;overflow:hidden}
.tile:active{background:var(--surface2)}
.tile.x{background:var(--danger-soft);border-color:var(--danger-border)}
.ts{font-size:2.6rem;font-weight:700;line-height:1;letter-spacing:-.03em}
.tile.x .ts{color:var(--danger);font-size:2.4rem}
.tc{position:absolute;top:8px;right:10px;font-size:1.05rem;font-weight:600;color:var(--muted);min-width:1.4em;text-align:right;font-variant-numeric:tabular-nums}
.tc.has{color:var(--accent)}
.tm{position:absolute;bottom:6px;right:6px;width:32px;height:28px;border-radius:8px;background:var(--surface2);border:1px solid var(--border);color:var(--muted);font:inherit;font-size:.85rem;font-weight:600;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:5;padding:0}
.tm:active{filter:brightness(.92)}
.tile.x .tm{background:var(--danger-soft);color:var(--danger);border-color:var(--danger-border)}
.foot{text-align:center;font-size:.75rem;color:var(--muted);padding:4px 0 0}
.toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%) translateY(10px);background:#101828;color:#fff;padding:10px 16px;border-radius:12px;font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;z-index:50;white-space:nowrap}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}
`;

const MARKUP=`
<div class="rr">
  <div class="stats">
    <div class="stat"><div class="sv" id="shots">0</div><div class="sl">Schüsse</div></div>
    <div class="stat"><div class="sv" id="rings">0</div><div class="sl">Ringe</div></div>
    <div class="stat"><div class="sv" id="avg">0.00</div><div class="sl">Ø Ringe</div></div>
  </div>
  <div class="ctrl">
    <button class="b danger" id="reset" title="Alles zurücksetzen">🗑 Löschen</button>
    <button class="b" id="undo" title="Letzten Treffer rückgängig">↶ Rückgängig</button>
    <button class="b" id="copy" title="Ergebnis kopieren">⧉ Kopieren</button>
  </div>
  <div class="grid" id="grid"></div>
  <div class="foot">Tippe auf eine Zahl zum Hinzufügen · −1 zum Entfernen</div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
</div>`;

function RingrechnerBuild(){
  const sec=document.createElement('section');
  sec.className='panel';
  sec.id='tab-ring';
  const root=sec.attachShadow({mode:'open'});
  root.innerHTML='<style>'+STYLE+'</style>'+MARKUP;
  const $=id=>root.getElementById(id);
  const gridEl=$('grid'),toastEl=$('toast');

  let counts={},history=[];
  SCORES.forEach(s=>counts[s]=0);

  const total=()=>Object.values(counts).reduce((a,b)=>a+b,0);
  const rings=()=>SCORES.filter(s=>s!=='X').reduce((a,s)=>a+s*(counts[s]||0),0);
  const avg=()=>{const n=total();return n?(rings()/n).toFixed(2):'0.00'};

  function save(){try{localStorage.setItem(KEY,JSON.stringify({counts,history}))}catch(e){}}
  function load(){
    try{
      const d=JSON.parse(localStorage.getItem(KEY)||'null');
      if(d){
        if(d.counts)counts={...counts,...d.counts};
        if(Array.isArray(d.history))history=d.history;
      }
    }catch(e){}
  }

  let tt;
  function toast(msg){
    toastEl.textContent=msg;
    toastEl.classList.add('show');
    clearTimeout(tt);
    tt=setTimeout(()=>toastEl.classList.remove('show'),1800);
  }

  function updateUI(){
    $('shots').textContent=total();
    $('rings').textContent=rings();
    $('avg').textContent=avg();
    gridEl.querySelectorAll('.tile').forEach(t=>{
      const c=counts[t.dataset.score]||0;
      const el=t.querySelector('.tc');
      el.textContent=c;
      el.classList.toggle('has',c>0);
    });
  }

  function add(score){
    counts[score]=(counts[score]||0)+1;
    history.push(score);
    if(history.length>200)history.shift();
    updateUI();save();
    if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){}
  }

  function remove(score){
    if((counts[score]||0)<=0)return;
    counts[score]--;
    const i=history.lastIndexOf(score);
    if(i>-1)history.splice(i,1);
    updateUI();save();
  }

  function undo(){
    if(!history.length){toast('Nichts zum Rückgängigmachen');return}
    const last=history.pop();
    if(counts[last]>0)counts[last]--;
    updateUI();save();
    toast('Rückgängig: '+last);
  }

  function resetAll(){
    if(total()===0){toast('Bereits leer');return}
    if(!confirm('Alle Treffer wirklich löschen?'))return;
    SCORES.forEach(s=>counts[s]=0);
    history=[];
    updateUI();save();
    toast('Alles gelöscht');
  }

  function fallbackCopy(text){
    const ta=document.createElement('textarea');
    ta.value=text;
    ta.style.position='fixed';
    ta.style.left='-9999px';
    root.append(ta);
    ta.select();
    let ok=false;
    try{ok=document.execCommand('copy')}catch(e){}
    ta.remove();
    toast(ok?'In Zwischenablage kopiert':'Kopieren fehlgeschlagen');
  }

  function copyResult(){
    const details=SCORES.filter(s=>counts[s]>0).map(s=>s+': '+counts[s]);
    const text='Ringrechner Ergebnis\n'+
      'Schüsse: '+total()+'\n'+
      'Ringe: '+rings()+'\n'+
      'Durchschnitt: '+avg()+
      (details.length?'\n\nAufschlüsselung:\n'+details.join(' · '):'');
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(text)
        .then(()=>toast('In Zwischenablage kopiert'))
        .catch(()=>fallbackCopy(text));
    }else fallbackCopy(text);
  }

  function renderGrid(){
    gridEl.innerHTML='';
    SCORES.forEach(s=>{
      const t=document.createElement('div');
      t.className='tile'+(s==='X'?' x':'');
      t.dataset.score=s;
      t.innerHTML='<div class="tc"></div><div class="ts">'+s+'</div>'+
        '<button class="tm" aria-label="Einen '+s+' entfernen">−1</button>';
      t.addEventListener('click',e=>{if(e.target.closest('.tm'))return;add(s)});
      t.querySelector('.tm').addEventListener('click',e=>{e.stopPropagation();remove(s)});
      gridEl.append(t);
    });
  }

  $('reset').addEventListener('click',resetAll);
  $('undo').addEventListener('click',undo);
  $('copy').addEventListener('click',copyResult);

  load();
  renderGrid();
  updateUI();
  return sec;
}

window.RingrechnerBuild=RingrechnerBuild;
})();
