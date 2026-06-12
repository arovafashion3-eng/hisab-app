import { useState, useEffect, useRef } from "react";

function useLS(key, init) {
  const [v, set] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; } catch { return init; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }, [key, v]);
  return [v, set];
}

const DEFAULT_CATS = [
  { id:"food",      label:"খাবার",      icon:"🍛",  color:"#e8a838" },
  { id:"transport", label:"যাতায়াত",   icon:"🚌",  color:"#4a9eff" },
  { id:"personal",  label:"ব্যক্তিগত", icon:"👤",  color:"#b06be0" },
  { id:"utility",   label:"বিল",        icon:"💡",  color:"#e0c84a" },
  { id:"education", label:"শিক্ষা",     icon:"📚",  color:"#4ac8d8" },
  { id:"health",    label:"স্বাস্থ্য",  icon:"🏥",  color:"#e04a4a" },
  { id:"entertain", label:"বিনোদন",     icon:"🎬",  color:"#e04a9a" },
  { id:"shopping",  label:"কেনাকাটা",  icon:"🛍️", color:"#4ad88a" },
  { id:"other",     label:"অন্যান্য",  icon:"📦",  color:"#8890a0" },
];

const EMOJI_OPTIONS = ["🍔","🍕","☕","🍺","🎵","🎮","✈️","🏠","💊","👕","🎁","📱","💻","🚗","⚽","🎯","📷","🌿","🐾","💈","🧴","🧹","🔧","📝","💼","🏋️","🎓","🌍","🛒","🎪"];
const MONTHS_BN = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
const MONTHS_S  = ["জান","ফেব","মার","এপ্র","মে","জুন","জুল","আগ","সেপ","অক্ট","নভ","ডিস"];
const COLORS = ["#e8a838","#4a9eff","#b06be0","#e04a4a","#4ad88a","#e04a9a","#4ac8d8","#e0c84a","#ff7043","#ab47bc","#26a69a","#ef5350"];

const NOW = new Date();
const THIS_MONTH = `${NOW.getFullYear()}-${String(NOW.getMonth()+1).padStart(2,"0")}`;
const fm = n => "৳" + Math.abs(Number(n)||0).toLocaleString("en-IN");
const mlabel = ym => { const [y,m]=ym.split("-"); return `${MONTHS_BN[+m-1]} ${y}`; };

// ── Monefy-style Pie (segments, not donut) ────────────────────────────
function MonefyPie({ slices, size = 240 }) {
  const cx = size / 2, cy = size / 2, R = size / 2 - 2;
  const total = slices.reduce((a,s) => a + s.v, 0);
  if (!total) return (
    <svg width={size} height={size}>
      <circle cx={cx} cy={cy} r={R} fill="#1a2e1a" stroke="#2a3e2a" strokeWidth={1}/>
      <text x={cx} y={cy+5} textAnchor="middle" fill="#3a5a3a" fontSize={13}>কোনো খরচ নেই</text>
    </svg>
  );
  let angle = -Math.PI / 2;
  const paths = [];
  slices.forEach((s, i) => {
    const sweep = (s.v / total) * 2 * Math.PI;
    const x1 = cx + R * Math.cos(angle);
    const y1 = cy + R * Math.sin(angle);
    const x2 = cx + R * Math.cos(angle + sweep);
    const y2 = cy + R * Math.sin(angle + sweep);
    const large = sweep > Math.PI ? 1 : 0;
    const midA = angle + sweep / 2;
    const lx = cx + (R * 0.65) * Math.cos(midA);
    const ly = cy + (R * 0.65) * Math.sin(midA);
    paths.push({ d:`M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`,
      color: s.color, icon: s.icon, lx, ly, pct: Math.round(s.v/total*100), id: s.id });
    angle += sweep;
  });
  return (
    <svg width={size} height={size} style={{display:"block"}}>
      <circle cx={cx} cy={cy} r={R+1} fill="#0d180d"/>
      {paths.map((p,i) => (
        <g key={i}>
          <path d={p.d} fill={p.color} stroke="#0d180d" strokeWidth={2}
            style={{transition:"opacity .2s", cursor:"pointer"}}
            onClick={() => p.onClick && p.onClick(p.id)}/>
          {p.pct >= 8 && (
            <text x={p.lx} y={p.ly+5} textAnchor="middle" fontSize={16} style={{pointerEvents:"none"}}>{p.icon}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

// ── Add Transaction Sheet ─────────────────────────────────────────────
function AddSheet({ type: initType, precat, cats, onAdd, onClose }) {
  const [type, setType] = useState(initType || "expense");
  const [amount, setAmount] = useState("");
  const [cat, setCat] = useState(precat || cats[0]?.id || "food");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(NOW.toISOString().slice(0,10));
  const ref = useRef();
  useEffect(() => { setTimeout(() => ref.current?.focus(), 100); }, []);

  const submit = () => {
    if (!amount || +amount <= 0) return;
    onAdd({ id: Date.now(), type, amount: +amount,
      category: type === "income" ? "income" : cat,
      note: note || (type==="income" ? "আয়" : cats.find(c=>c.id===cat)?.label || "খরচ"),
      date });
    onClose();
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:500,
      display:"flex",alignItems:"flex-end"}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{background:"#0d180d",borderRadius:"22px 22px 0 0",width:"100%",
        padding:"16px 16px 48px",borderTop:"1px solid #2a3a2a",maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{width:36,height:4,background:"#2a3a2a",borderRadius:2,margin:"0 auto 14px"}}/>

        {/* type toggle */}
        <div style={{display:"flex",gap:4,background:"#080f08",borderRadius:14,padding:4,marginBottom:14}}>
          {[["expense","খরচ","#e04a4a"],["income","আয়","#4ade80"]].map(([v,l,c])=>(
            <button key={v} onClick={()=>setType(v)}
              style={{flex:1,padding:"10px 0",borderRadius:10,border:"none",cursor:"pointer",
                fontWeight:800,fontSize:14,fontFamily:"inherit",transition:"all .2s",
                background:type===v?c+"33":"transparent",
                color:type===v?c:"#3a5a3a"}}>
              {l}
            </button>
          ))}
        </div>

        {/* amount big */}
        <div style={{background:"#080f08",borderRadius:16,padding:"16px 12px 12px",marginBottom:14,textAlign:"center"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:4}}>
            <span style={{fontSize:28,color:"#3a5a3a",fontWeight:300}}>৳</span>
            <input ref={ref} type="number" value={amount} onChange={e=>setAmount(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="০"
              style={{background:"none",border:"none",outline:"none",fontSize:48,fontWeight:800,
                width:180,textAlign:"center",fontFamily:"inherit",
                color:type==="expense"?"#e04a4a":"#4ade80"}}/>
          </div>
          <div style={{display:"flex",gap:8,marginTop:8}}>
            <input value={note} onChange={e=>setNote(e.target.value)} placeholder="নোট…"
              style={{flex:1,background:"#0d180d",border:"1px solid #1a2e1a",borderRadius:9,
                padding:"8px 10px",color:"#8ab88a",fontSize:12,outline:"none",fontFamily:"inherit"}}/>
            <input type="date" value={date} onChange={e=>setDate(e.target.value)}
              style={{background:"#0d180d",border:"1px solid #1a2e1a",borderRadius:9,
                padding:"8px 10px",color:"#8ab88a",fontSize:12,outline:"none",fontFamily:"inherit"}}/>
          </div>
        </div>

        {/* categories */}
        {type==="expense" && (
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:7,marginBottom:14}}>
            {cats.map(c=>(
              <button key={c.id} onClick={()=>setCat(c.id)}
                style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3,
                  padding:"10px 6px",borderRadius:13,cursor:"pointer",fontFamily:"inherit",
                  border:`2px solid ${cat===c.id?c.color:"transparent"}`,
                  background:cat===c.id?c.color+"28":"#080f08",transition:"all .15s"}}>
                <span style={{fontSize:22}}>{c.icon}</span>
                <span style={{fontSize:9,fontWeight:700,color:cat===c.id?c.color:"#3a5a3a",textAlign:"center",lineHeight:1.2}}>{c.label}</span>
              </button>
            ))}
          </div>
        )}

        <button onClick={submit}
          style={{width:"100%",padding:15,borderRadius:14,border:"none",cursor:"pointer",
            fontWeight:800,fontSize:16,fontFamily:"inherit",
            background:type==="expense"?"linear-gradient(135deg,#c0392b,#e04a4a)":"linear-gradient(135deg,#16a34a,#22c55e)",
            color:"#fff",boxShadow:type==="expense"?"0 4px 20px #e04a4a44":"0 4px 20px #22c55e44"}}>
          ✓ যোগ করুন
        </button>
      </div>
    </div>
  );
}

// ── Custom Category Sheet ─────────────────────────────────────────────
function NewCatSheet({ onSave, onClose }) {
  const [label, setLabel] = useState("");
  const [icon, setIcon]   = useState("🎯");
  const [color, setColor] = useState(COLORS[0]);
  const [showEmoji, setShowEmoji] = useState(false);

  const save = () => {
    if (!label.trim()) return;
    onSave({ id: "cat_"+Date.now(), label: label.trim(), icon, color });
    onClose();
  };

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:600,
      display:"flex",alignItems:"flex-end"}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{background:"#0d180d",borderRadius:"22px 22px 0 0",width:"100%",
        padding:"16px 16px 48px",borderTop:"1px solid #2a3a2a"}}>
        <div style={{width:36,height:4,background:"#2a3a2a",borderRadius:2,margin:"0 auto 14px"}}/>
        <div style={{fontWeight:800,fontSize:16,color:"#8ad88a",marginBottom:16}}>নতুন ক্যাটাগরি</div>

        {/* Preview */}
        <div style={{display:"flex",justifyContent:"center",marginBottom:16}}>
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:4,
            padding:"14px 24px",borderRadius:16,background:color+"22",border:`2px solid ${color}`}}>
            <span style={{fontSize:32}}>{icon}</span>
            <span style={{fontSize:13,fontWeight:700,color}}>{label||"ক্যাটাগরি"}</span>
          </div>
        </div>

        {/* Name */}
        <div style={{marginBottom:12}}>
          <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:4}}>নাম *</label>
          <input value={label} onChange={e=>setLabel(e.target.value)} placeholder="যেমন: পোষা প্রাণী"
            style={{width:"100%",background:"#080f08",border:"1px solid #1a2e1a",borderRadius:10,
              padding:"10px 12px",color:"#8ab88a",fontSize:14,outline:"none",fontFamily:"inherit",boxSizing:"border-box"}}/>
        </div>

        {/* Icon picker */}
        <div style={{marginBottom:12}}>
          <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:4}}>আইকন</label>
          <button onClick={()=>setShowEmoji(!showEmoji)}
            style={{background:"#080f08",border:"1px solid #1a2e1a",borderRadius:10,
              padding:"8px 16px",fontSize:22,cursor:"pointer",marginBottom:showEmoji?8:0}}>
            {icon}
          </button>
          {showEmoji && (
            <div style={{display:"flex",flexWrap:"wrap",gap:6,background:"#080f08",
              borderRadius:12,padding:10,border:"1px solid #1a2e1a"}}>
              {EMOJI_OPTIONS.map(e=>(
                <button key={e} onClick={()=>{setIcon(e);setShowEmoji(false);}}
                  style={{fontSize:20,background:icon===e?"#2a4a2a":"none",border:"none",
                    borderRadius:8,padding:"4px 6px",cursor:"pointer"}}>
                  {e}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Color picker */}
        <div style={{marginBottom:16}}>
          <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:6}}>রং</label>
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
            {COLORS.map(c=>(
              <button key={c} onClick={()=>setColor(c)}
                style={{width:28,height:28,borderRadius:"50%",background:c,border:`3px solid ${color===c?"#fff":"transparent"}`,
                  cursor:"pointer",boxShadow:color===c?`0 0 8px ${c}`:"none"}}/>
            ))}
          </div>
        </div>

        <button onClick={save}
          style={{width:"100%",padding:14,borderRadius:14,border:"none",cursor:"pointer",
            fontWeight:800,fontSize:15,fontFamily:"inherit",
            background:`linear-gradient(135deg,${color},${color}cc)`,color:"#fff"}}>
          ✓ ক্যাটাগরি যোগ করুন
        </button>
      </div>
    </div>
  );
}

// ── Finance Screen ────────────────────────────────────────────────────
function FinanceScreen() {
  const [txns, setTxns]   = useLS("hisab_txns", []);
  const [customCats, setCustomCats] = useLS("hisab_custom_cats", []);
  const [month, setMonth] = useState(THIS_MONTH);
  const [sheet, setSheet] = useState(null);
  const [newCat, setNewCat] = useState(false);
  const [activeCat, setActiveCat] = useState(null);
  const [showAll, setShowAll] = useState(false);

  const allCats = [...DEFAULT_CATS, ...customCats];
  const mt = txns.filter(t => t.date?.slice(0,7) === month);
  const income  = mt.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0);
  const expense = mt.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
  const balance = income - expense;

  const catTotals = allCats.map(c=>({
    ...c, v: mt.filter(t=>t.type==="expense"&&t.category===c.id).reduce((a,t)=>a+t.amount,0)
  })).filter(c=>c.v>0).sort((a,b)=>b.v-a.v);

  const addTxn = t => setTxns(p=>[t,...p]);
  const delTxn = id => setTxns(p=>p.filter(t=>t.id!==id));
  const shiftM  = d => {
    let [y,m]=month.split("-").map(Number); m+=d;
    if(m>12){m=1;y++;} if(m<1){m=12;y--;}
    setMonth(`${y}-${String(m).padStart(2,"0")}`); setActiveCat(null);
  };

  const displayTxns = activeCat
    ? mt.filter(t=>t.category===activeCat)
    : mt.slice(0, showAll ? mt.length : 10);

  const activeCatObj = activeCat ? allCats.find(c=>c.id===activeCat) : null;

  return (
    <div style={{paddingBottom:110}}>

      {/* Month nav */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"4px 0 8px"}}>
        <button onClick={()=>shiftM(-1)} style={{background:"none",border:"none",color:"#3a5a3a",fontSize:24,cursor:"pointer",padding:"2px 10px"}}>‹</button>
        <span style={{fontSize:14,fontWeight:800,color:"#8ad88a",letterSpacing:.3}}>{mlabel(month)}</span>
        <button onClick={()=>shiftM(1)}  style={{background:"none",border:"none",color:"#3a5a3a",fontSize:24,cursor:"pointer",padding:"2px 10px"}}>›</button>
      </div>

      {/* ── INCOME / EXPENSE buttons (Monefy top) ── */}
      <div style={{display:"flex",gap:10,marginBottom:16}}>
        <button onClick={()=>setSheet({type:"income"})}
          style={{flex:1,background:"#0a1a0a",border:"1px solid #1a3a1a",borderRadius:16,
            padding:"14px 10px",cursor:"pointer",fontFamily:"inherit",textAlign:"center",
            boxShadow:"inset 0 1px 0 #2a5a2a22"}}>
          <div style={{fontSize:10,color:"#4ade80",fontWeight:700,letterSpacing:.8,marginBottom:4}}>▲ আয়</div>
          <div style={{fontSize:20,fontWeight:800,color:"#4ade80",lineHeight:1}}>{fm(income)}</div>
        </button>
        <button onClick={()=>setSheet({type:"expense"})}
          style={{flex:1,background:"#1a0a0a",border:"1px solid #3a1a1a",borderRadius:16,
            padding:"14px 10px",cursor:"pointer",fontFamily:"inherit",textAlign:"center",
            boxShadow:"inset 0 1px 0 #5a2a2a22"}}>
          <div style={{fontSize:10,color:"#f87171",fontWeight:700,letterSpacing:.8,marginBottom:4}}>▼ খরচ</div>
          <div style={{fontSize:20,fontWeight:800,color:"#f87171",lineHeight:1}}>{fm(expense)}</div>
        </button>
      </div>

      {/* ── BIG PIE CIRCLE (Monefy exact) ── */}
      <div style={{position:"relative",display:"flex",flexDirection:"column",alignItems:"center",marginBottom:16}}>
        <div style={{position:"relative"}}>
          <MonefyPie
            slices={catTotals.map(c=>({...c, onClick:id=>setActiveCat(activeCat===id?null:id)}))}
            size={230}/>
          {/* Center overlay balance */}
          <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",
            alignItems:"center",justifyContent:"center",pointerEvents:"none"}}>
            <div style={{width:90,height:90,borderRadius:"50%",background:"#060e06",
              display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
              boxShadow:"0 0 0 3px #0d180d"}}>
              {activeCatObj ? <>
                <span style={{fontSize:20}}>{activeCatObj.icon}</span>
                <span style={{fontSize:12,fontWeight:800,color:activeCatObj.color}}>
                  {fm(catTotals.find(c=>c.id===activeCat)?.v||0)}
                </span>
              </> : <>
                <span style={{fontSize:9,color:"#3a5a3a",marginBottom:1}}>ব্যালেন্স</span>
                <span style={{fontSize:18,fontWeight:800,lineHeight:1,
                  color:balance>=0?"#4ade80":"#f87171"}}>
                  {balance<0?"-":""}{fm(balance)}
                </span>
              </>}
            </div>
          </div>
        </div>

        {/* + Add button below circle (Monefy style) */}
        <button onClick={()=>setSheet({type:"expense"})}
          style={{marginTop:14,width:52,height:52,borderRadius:"50%",
            background:"linear-gradient(135deg,#16a34a,#22c55e)",border:"3px solid #060e06",
            color:"#fff",fontSize:26,cursor:"pointer",
            boxShadow:"0 4px 18px #16a34a66",display:"flex",alignItems:"center",justifyContent:"center",
            transition:"transform .1s"}}
          onMouseDown={e=>e.currentTarget.style.transform="scale(.9)"}
          onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}>
          +
        </button>
      </div>

      {/* ── CATEGORY LIST (Monefy style rows) ── */}
      <div style={{background:"#0a140a",borderRadius:16,overflow:"hidden",
        border:"1px solid #1a2e1a",marginBottom:12}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
          padding:"10px 14px 6px"}}>
          <span style={{fontSize:11,color:"#3a5a3a",fontWeight:700}}>খরচের বিভাগ</span>
          <button onClick={()=>setNewCat(true)}
            style={{background:"#1a3a1a",border:"none",borderRadius:8,padding:"4px 10px",
              color:"#4ade80",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
            + নতুন ক্যাটাগরি
          </button>
        </div>

        {catTotals.length === 0 && (
          <div style={{padding:"16px 14px",fontSize:12,color:"#2a4a2a",textAlign:"center"}}>
            এই মাসে কোনো খরচ নেই
          </div>
        )}

        {catTotals.map((c,i) => {
          const pct = expense ? Math.round(c.v/expense*100) : 0;
          const isActive = activeCat===c.id;
          return (
            <button key={c.id} onClick={()=>setActiveCat(isActive?null:c.id)}
              style={{width:"100%",display:"flex",alignItems:"center",gap:10,
                padding:"10px 14px",background:isActive?c.color+"18":"transparent",
                border:"none",borderTop:i>0?"1px solid #0d180d":"none",
                cursor:"pointer",fontFamily:"inherit",textAlign:"left"}}>
              {/* color dot */}
              <div style={{width:10,height:10,borderRadius:"50%",background:c.color,flexShrink:0}}/>
              <span style={{fontSize:17,flexShrink:0}}>{c.icon}</span>
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                  <span style={{fontSize:13,fontWeight:700,color:isActive?c.color:"#8ab88a"}}>{c.label}</span>
                  <span style={{fontSize:13,fontWeight:800,color:c.color}}>{fm(c.v)}</span>
                </div>
                <div style={{height:3,background:"#0d180d",borderRadius:2}}>
                  <div style={{height:3,borderRadius:2,background:c.color,
                    width:`${pct}%`,transition:"width .5s ease",
                    boxShadow:`0 0 6px ${c.color}88`}}/>
                </div>
              </div>
              <span style={{fontSize:10,color:"#3a5a3a",minWidth:28,textAlign:"right"}}>{pct}%</span>
            </button>
          );
        })}

        {/* Custom categories — show all (even empty) */}
        {customCats.length > 0 && (
          <div style={{padding:"8px 14px",borderTop:"1px solid #0d180d"}}>
            <span style={{fontSize:10,color:"#2a4a2a"}}>কাস্টম ক্যাটাগরি: </span>
            {customCats.map(c=>(
              <span key={c.id} style={{fontSize:10,color:c.color,marginRight:8}}>{c.icon} {c.label}</span>
            ))}
          </div>
        )}
      </div>

      {/* ── TRANSACTIONS ── */}
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <span style={{fontSize:12,color:"#3a5a3a"}}>
            {activeCatObj ? `${activeCatObj.icon} ${activeCatObj.label}` : "লেনদেন"}
            {activeCat && <button onClick={()=>setActiveCat(null)}
              style={{background:"none",border:"none",color:"#3a5a3a",cursor:"pointer",marginLeft:6,fontSize:12}}>✕</button>}
          </span>
          <span style={{fontSize:11,color:"#2a4a2a"}}>{displayTxns.length}টি</span>
        </div>
        {displayTxns.length===0 && (
          <div style={{textAlign:"center",color:"#1a2e1a",padding:24,fontSize:13}}>কোনো লেনদেন নেই</div>
        )}
        {displayTxns.map(t=>{
          const c = allCats.find(x=>x.id===t.category);
          const isInc = t.type==="income";
          return (
            <div key={t.id} style={{display:"flex",alignItems:"center",gap:10,
              background:"#0a140a",border:"1px solid #1a2e1a",borderRadius:12,
              padding:"10px 12px",marginBottom:7,
              borderLeft:`3px solid ${isInc?"#4ade80":c?.color||"#8890a0"}`}}>
              <div style={{width:34,height:34,borderRadius:9,flexShrink:0,
                display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,
                background:(isInc?"#4ade80":c?.color||"#8890a0")+"22"}}>
                {isInc?"💚":c?.icon||"📦"}
              </div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,color:"#8ab88a",fontWeight:600,
                  whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{t.note}</div>
                <div style={{fontSize:10,color:"#2a4a2a"}}>{t.date}
                  {!isInc&&c&&<span style={{color:c.color,marginLeft:5}}>{c.label}</span>}
                </div>
              </div>
              <span style={{fontSize:14,fontWeight:800,color:isInc?"#4ade80":"#e2e8f0"}}>
                {isInc?"+":"-"}{fm(t.amount)}
              </span>
              <button onClick={()=>delTxn(t.id)}
                style={{background:"none",border:"none",color:"#1a2e1a",cursor:"pointer",fontSize:18}}>×</button>
            </div>
          );
        })}
        {!activeCat && mt.length>10 && (
          <button onClick={()=>setShowAll(v=>!v)}
            style={{width:"100%",padding:"8px 0",background:"none",border:"1px solid #1a2e1a",
              borderRadius:10,color:"#3a5a3a",fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
            {showAll?"কম দেখুন ↑":`আরো ${mt.length-10}টি দেখুন ↓`}
          </button>
        )}
      </div>

      {sheet && <AddSheet {...sheet} cats={allCats} onAdd={addTxn} onClose={()=>setSheet(null)}/>}
      {newCat && <NewCatSheet onSave={c=>setCustomCats(p=>[...p,c])} onClose={()=>setNewCat(false)}/>}
    </div>
  );
}

// ── Shared BottomSheet ────────────────────────────────────────────────
function BottomSheet({title,children,onClose}) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:500,display:"flex",alignItems:"flex-end"}}
      onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{background:"#0d180d",borderRadius:"22px 22px 0 0",width:"100%",
        padding:"16px 16px 48px",borderTop:"1px solid #2a3a2a",maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{width:36,height:4,background:"#2a3a2a",borderRadius:2,margin:"0 auto 14px"}}/>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:14}}>
          <span style={{fontSize:16,fontWeight:800,color:"#8ad88a"}}>{title}</span>
          <button onClick={onClose} style={{background:"none",border:"none",color:"#3a5a3a",fontSize:22,cursor:"pointer"}}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Student Card (shared by batch & home tuition) ─────────────────────
function StudentCard({ s, months6, onPay, onEdit, onClose, onReopen, onUnmark, getDues }) {
  const paidNow = !!s.payments.find(p=>p.month===THIS_MONTH);
  const dues = getDues(s);
  return (
    <div style={{background:"#080f08",borderRadius:13,padding:12,marginBottom:8,
      border:`1px solid ${s.active?(paidNow?"#16603490":dues.length>0?"#7f1d1d60":"#1a2e1a"):"#1a2e1a"}`,
      opacity:s.active?1:.6}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap",marginBottom:2}}>
            <span style={{fontWeight:800,fontSize:14,color:"#8ad88a"}}>{s.name}</span>
            {!s.active&&<Chip bg="#1a2e1a" color="#3a5a3a">বন্ধ</Chip>}
            {s.active&&paidNow&&<Chip bg="#16603422" color="#4ade80" border="#166034">✓ দিয়েছে</Chip>}
            {s.active&&!paidNow&&<Chip bg="#7f1d1d22" color="#f87171" border="#7f1d1d">বাকি</Chip>}
          </div>
          <div style={{fontSize:10,color:"#2a4a2a"}}>
            {s.subject&&<span style={{marginRight:6}}>📖 {s.subject}</span>}
            {s.phone&&<span>📞 {s.phone}</span>}
          </div>
          <div style={{marginTop:3,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:12,fontWeight:700,color:"#e8a838"}}>{fm(s.fee)}/মাস</span>
            {dues.length>0&&<span style={{fontSize:10,color:"#f87171"}}>• {dues.length} মাস বাকি</span>}
          </div>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:4,alignItems:"flex-end",flexShrink:0,marginLeft:8}}>
          {s.active&&<>
            <button onClick={()=>onPay(s)}
              style={{padding:"5px 10px",borderRadius:8,border:`1px solid ${paidNow?"#166034":"#16a34a"}`,
                cursor:"pointer",fontSize:10,fontWeight:700,fontFamily:"inherit",
                background:paidNow?"#16603422":"#16a34a22",color:"#4ade80",whiteSpace:"nowrap"}}>
              {paidNow?"✓ পরিশোধ":"+ পেমেন্ট"}
            </button>
            <div style={{display:"flex",gap:3}}>
              <button onClick={()=>onEdit(s)} style={{padding:"3px 7px",borderRadius:6,border:"1px solid #1a2e1a",cursor:"pointer",fontSize:10,background:"none",color:"#3a5a3a",fontFamily:"inherit"}}>✏️</button>
              <button onClick={()=>onClose(s.id)} style={{padding:"3px 7px",borderRadius:6,border:"1px solid #7f1d1d",cursor:"pointer",fontSize:10,background:"none",color:"#f87171",fontFamily:"inherit"}}>✕</button>
            </div>
          </>}
          {!s.active&&<button onClick={()=>onReopen(s.id)} style={{padding:"5px 9px",borderRadius:8,border:"1px solid #166034",cursor:"pointer",fontSize:10,background:"none",color:"#4ade80",fontFamily:"inherit"}}>↺ সক্রিয়</button>}
        </div>
      </div>
      {/* 6-month strip */}
      <div style={{display:"flex",gap:3}}>
        {months6.map(m=>{
          const paid=!!s.payments.find(p=>p.month===m);
          const isDue=getDues(s).includes(m);
          const [,mo]=m.split("-");
          return (
            <button key={m} onClick={()=>{if(paid&&window.confirm(`${MONTHS_S[+mo-1]} পেমেন্ট বাতিল?`))onUnmark(s.id,m);}}
              style={{flex:1,padding:"3px 0",borderRadius:5,border:"none",cursor:paid?"pointer":"default",
                background:paid?"#16603444":isDue?"#7f1d1d44":"#0a140a",
                color:paid?"#4ade80":isDue?"#f87171":"#1a2e1a",fontSize:8,fontWeight:700,fontFamily:"inherit"}}>
              {MONTHS_S[+mo-1]}<br/><span style={{fontSize:11}}>{paid?"✓":isDue?"✗":"·"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Chip helper ───────────────────────────────────────────────────────
function Chip({children,bg,color,border}) {
  return <span style={{fontSize:9,padding:"2px 7px",borderRadius:20,background:bg,color,
    border:`1px solid ${border||"transparent"}`,fontWeight:700}}>{children}</span>;
}

// ── Students Screen ───────────────────────────────────────────────────
function StudentsScreen() {
  const [students, setStudents] = useLS("hisab_students", []);
  const [batches,  setBatches]  = useLS("hisab_batches",  []);

  // modals
  const [addType,    setAddType]    = useState(null);   // "batch"|"home"|null
  const [editModal,  setEditModal]  = useState(null);   // student obj or null
  const [batchModal, setBatchModal] = useState(null);   // "new" or batch obj
  const [payModal,   setPayModal]   = useState(null);   // student obj
  const [openBatch,  setOpenBatch]  = useState({});     // {batchId: bool}
  const [viewClosed, setViewClosed] = useState(false);

  // forms
  const [sForm, setSForm] = useState({name:"",subject:"",fee:"",phone:"",batchId:""});
  const [bForm, setBForm] = useState({name:"",subject:"",fee:""});
  const [payMonth, setPayMonth] = useState(THIS_MONTH);
  const [payNote,  setPayNote]  = useState("");

  // ── helpers ──
  function getDues(s) {
    const [sy,sm]=(s.joinDate||THIS_MONTH).split("-").map(Number);
    const [ey,em]=(s.closeDate||THIS_MONTH).split("-").map(Number);
    const res=[]; let y=sy,m=sm;
    while(y<ey||(y===ey&&m<=em)){
      const k=`${y}-${String(m).padStart(2,"0")}`;
      if(!s.payments.find(p=>p.month===k)) res.push(k);
      m++;if(m>12){m=1;y++;}
    } return res;
  }
  function last6() {
    const r=[]; let [y,m]=[+THIS_MONTH.slice(0,4),+THIS_MONTH.slice(5)];
    for(let i=0;i<6;i++){
      r.unshift(`${y}-${String(m).padStart(2,"0")}`); m--;if(m<1){m=12;y--;}
    } return r;
  }
  const months6 = last6();

  // ── student actions ──
  const markPaid = () => {
    setStudents(p=>p.map(s=>{
      if(s.id!==payModal.id||s.payments.find(x=>x.month===payMonth)) return s;
      return {...s,payments:[...s.payments,{month:payMonth,date:new Date().toLocaleDateString("en-GB"),note:payNote}]};
    }));
    setPayModal(null);
  };
  const unmark  = (sid,m) => setStudents(p=>p.map(s=>s.id!==sid?s:{...s,payments:s.payments.filter(x=>x.month!==m)}));
  const closeS  = id => setStudents(p=>p.map(s=>s.id===id?{...s,active:false,closeDate:THIS_MONTH}:s));
  const reopen  = id => setStudents(p=>p.map(s=>s.id===id?{...s,active:true,closeDate:undefined}:s));

  const saveStudent = () => {
    if(!sForm.name||!sForm.fee) return;
    if(editModal) {
      setStudents(p=>p.map(s=>s.id===editModal.id?{...s,...sForm,fee:+sForm.fee}:s));
    } else {
      setStudents(p=>[...p,{id:Date.now(),...sForm,fee:+sForm.fee,
        type: addType,  // "batch"|"home"
        active:true,payments:[],joinDate:THIS_MONTH}]);
    }
    setAddType(null); setEditModal(null);
  };

  // ── batch actions ──
  const saveBatch = () => {
    if(!bForm.name) return;
    if(batchModal==="new") setBatches(p=>[...p,{id:"b"+Date.now(),...bForm}]);
    else setBatches(p=>p.map(b=>b.id===batchModal.id?{...b,...bForm}:b));
    setBatchModal(null);
  };
  const deleteBatch = (bid) => {
    if(!window.confirm("এই ব্যাচ মুছবেন? ছাত্ররা থাকবে তবে ব্যাচ-মুক্ত হবে।")) return;
    setBatches(p=>p.filter(b=>b.id!==bid));
    setStudents(p=>p.map(s=>s.batchId===bid?{...s,batchId:""}:s));
  };

  // ── mark all in batch paid ──
  const markBatchPaid = (bid, month) => {
    setStudents(p=>p.map(s=>{
      if(s.batchId!==bid||!s.active||s.payments.find(x=>x.month===month)) return s;
      return {...s,payments:[...s.payments,{month,date:new Date().toLocaleDateString("en-GB"),note:""}]};
    }));
  };

  // ── derived ──
  const allActive = students.filter(s=>s.active);
  const collected = allActive.reduce((a,s)=>a+(s.payments.find(p=>p.month===THIS_MONTH)?s.fee:0),0);
  const due       = allActive.reduce((a,s)=>a+(s.payments.find(p=>p.month===THIS_MONTH)?0:s.fee),0);

  const homeTuitions = students.filter(s=>s.type==="home" && (viewClosed ? !s.active : s.active));
  const batchStudentsOf = (bid, inclClosed=false) =>
    students.filter(s=>s.batchId===bid && (inclClosed ? true : s.active));

  // batch summary for this month
  const batchSummary = (bid) => {
    const ss = batchStudentsOf(bid);
    const total = ss.reduce((a,s)=>a+s.fee,0);
    const paidAmt = ss.filter(s=>s.payments.find(p=>p.month===THIS_MONTH)).reduce((a,s)=>a+s.fee,0);
    const paidCount = ss.filter(s=>s.payments.find(p=>p.month===THIS_MONTH)).length;
    return {total, paidAmt, paidCount, count:ss.length};
  };

  return (
    <div style={{paddingBottom:100}}>

      {/* Summary strip */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:14}}>
        {[
          {l:"মোট ছাত্র", v:allActive.length, c:"#4ade80", i:"👥"},
          {l:"পেয়েছি",   v:fm(collected),     c:"#4ade80", i:"✅"},
          {l:"বাকি",     v:fm(due),            c:"#f87171", i:"⏳"},
        ].map(x=>(
          <div key={x.l} style={{background:"#0a140a",border:"1px solid #1a2e1a",borderRadius:14,padding:"12px 8px",textAlign:"center"}}>
            <div style={{fontSize:18}}>{x.i}</div>
            <div style={{fontSize:15,fontWeight:800,color:x.c,marginTop:2}}>{x.v}</div>
            <div style={{fontSize:9,color:"#2a4a2a",marginTop:1}}>{x.l}</div>
          </div>
        ))}
      </div>

      {/* Add buttons */}
      <div style={{display:"flex",gap:8,marginBottom:16}}>
        <button onClick={()=>{setBForm({name:"",subject:"",fee:""});setBatchModal("new");}}
          style={{flex:1,padding:"10px 0",borderRadius:11,border:"1px solid #16a34a44",
            background:"#16a34a11",color:"#4ade80",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
          + নতুন ব্যাচ
        </button>
        <button onClick={()=>{setSForm({name:"",subject:"",fee:"",phone:"",batchId:""});setAddType("home");}}
          style={{flex:1,padding:"10px 0",borderRadius:11,border:"1px solid #4a9eff44",
            background:"#4a9eff11",color:"#7ac8ff",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
          + হোম টিউশন
        </button>
      </div>

      {/* ══ BATCHES ══ */}
      {batches.length>0 && (
        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,color:"#3a5a3a",fontWeight:700,marginBottom:8,letterSpacing:.5}}>📚 ব্যাচ</div>
          {batches.map(b=>{
            const summ = batchSummary(b.id);
            const isOpen = openBatch[b.id];
            const allPaid = summ.count>0 && summ.paidCount===summ.count;
            const batchStudents = batchStudentsOf(b.id, viewClosed);
            return (
              <div key={b.id} style={{background:"#0a140a",border:`1px solid ${allPaid?"#16603460":"#1a2e1a"}`,
                borderRadius:16,marginBottom:10,overflow:"hidden"}}>

                {/* Batch header */}
                <div style={{padding:"12px 14px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                    <button onClick={()=>setOpenBatch(p=>({...p,[b.id]:!p[b.id]}))}
                      style={{display:"flex",alignItems:"center",gap:8,background:"none",border:"none",
                        cursor:"pointer",fontFamily:"inherit",padding:0}}>
                      <span style={{fontSize:16}}>{isOpen?"▾":"▸"}</span>
                      <span style={{fontSize:15,fontWeight:800,color:"#8ad88a"}}>{b.name}</span>
                      {b.subject&&<span style={{fontSize:11,color:"#3a5a3a"}}>• {b.subject}</span>}
                      <span style={{fontSize:11,color:"#3a5a3a"}}>{summ.count} জন</span>
                    </button>
                    <div style={{display:"flex",gap:5,alignItems:"center"}}>
                      {allPaid && <Chip bg="#16603422" color="#4ade80" border="#166034">✓ সবাই দিয়েছে</Chip>}
                      <button onClick={()=>{setBForm({name:b.name,subject:b.subject||"",fee:b.fee||""});setBatchModal(b);}}
                        style={{padding:"3px 7px",borderRadius:7,border:"1px solid #1a2e1a",cursor:"pointer",fontSize:11,background:"none",color:"#3a5a3a",fontFamily:"inherit"}}>✏️</button>
                      <button onClick={()=>deleteBatch(b.id)}
                        style={{padding:"3px 7px",borderRadius:7,border:"1px solid #7f1d1d",cursor:"pointer",fontSize:11,background:"none",color:"#f87171",fontFamily:"inherit"}}>🗑</button>
                    </div>
                  </div>

                  {/* Batch finance summary */}
                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                    <div style={{flex:1,height:4,background:"#0d180d",borderRadius:2}}>
                      <div style={{height:4,borderRadius:2,background:"#16a34a",
                        width:`${summ.total?Math.round(summ.paidAmt/summ.total*100):0}%`,
                        transition:"width .4s",boxShadow:"0 0 6px #16a34a88"}}/>
                    </div>
                    <span style={{fontSize:11,color:"#4ade80",fontWeight:700,whiteSpace:"nowrap"}}>
                      {fm(summ.paidAmt)} / {fm(summ.total)}
                    </span>
                    <span style={{fontSize:10,color:"#3a5a3a"}}>{summ.paidCount}/{summ.count}</span>
                  </div>

                  {/* Batch quick actions */}
                  <div style={{display:"flex",gap:6,marginTop:8}}>
                    <button onClick={()=>{setSForm({name:"",subject:b.subject||"",fee:b.fee||"",phone:"",batchId:b.id});setAddType("batch");}}
                      style={{flex:1,padding:"6px 0",borderRadius:8,border:"1px solid #16a34a44",
                        background:"#16a34a11",color:"#4ade80",fontWeight:700,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>
                      + ছাত্র যোগ
                    </button>
                    {!allPaid && summ.count>0 && (
                      <button onClick={()=>{if(window.confirm(`${b.name}-এর সবাইকে এই মাস paid করবেন?`))markBatchPaid(b.id,THIS_MONTH);}}
                        style={{flex:1,padding:"6px 0",borderRadius:8,border:"1px solid #4a9eff44",
                          background:"#4a9eff11",color:"#7ac8ff",fontWeight:700,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>
                        ✓ সবাইকে paid
                      </button>
                    )}
                  </div>
                </div>

                {/* Student list inside batch */}
                {isOpen && (
                  <div style={{borderTop:"1px solid #0d180d",padding:"8px 10px"}}>
                    {batchStudents.length===0 && (
                      <div style={{textAlign:"center",color:"#1a2e1a",padding:"12px 0",fontSize:12}}>কোনো ছাত্র নেই</div>
                    )}
                    {batchStudents.map(s=>(
                      <StudentCard key={s.id} s={s} months6={months6} getDues={getDues}
                        onPay={s=>{setPayModal(s);setPayMonth(THIS_MONTH);setPayNote("");}}
                        onEdit={s=>{setSForm({name:s.name,subject:s.subject||"",fee:s.fee,phone:s.phone||"",batchId:s.batchId||""});setEditModal(s);}}
                        onClose={closeS} onReopen={reopen} onUnmark={unmark}/>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ══ HOME TUITIONS ══ */}
      <div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div style={{fontSize:11,color:"#3a5a3a",fontWeight:700,letterSpacing:.5}}>🏠 হোম টিউশন</div>
          <button onClick={()=>setViewClosed(v=>!v)}
            style={{background:"none",border:"none",fontSize:11,color:"#3a5a3a",cursor:"pointer",fontFamily:"inherit"}}>
            {viewClosed?"সক্রিয় দেখুন":"বন্ধ দেখুন"}
          </button>
        </div>
        {homeTuitions.length===0 && (
          <div style={{textAlign:"center",color:"#1a2e1a",padding:"20px 0",fontSize:12}}>
            {viewClosed?"কোনো বন্ধ হোম টিউশন নেই":"কোনো হোম টিউশন নেই"}
          </div>
        )}
        {homeTuitions.map(s=>(
          <StudentCard key={s.id} s={s} months6={months6} getDues={getDues}
            onPay={s=>{setPayModal(s);setPayMonth(THIS_MONTH);setPayNote("");}}
            onEdit={s=>{setSForm({name:s.name,subject:s.subject||"",fee:s.fee,phone:s.phone||"",batchId:""});setEditModal(s);}}
            onClose={closeS} onReopen={reopen} onUnmark={unmark}/>
        ))}
      </div>

      {/* ══ Add/Edit Student Sheet ══ */}
      {(addType||editModal) && (
        <BottomSheet title={editModal?"ছাত্রের তথ্য সম্পাদনা": addType==="batch"?"ব্যাচে ছাত্র যোগ":"নতুন হোম টিউশন"}
          onClose={()=>{setAddType(null);setEditModal(null);}}>
          {[["name","নাম *"],["subject","বিষয়"],["fee","মাসিক ফি (টাকা) *"],["phone","ফোন"]].map(([k,l])=>(
            <div key={k} style={{marginBottom:11}}>
              <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:3}}>{l}</label>
              <input value={sForm[k]} onChange={e=>setSForm(f=>({...f,[k]:e.target.value}))}
                type={k==="fee"?"number":"text"}
                style={{width:"100%",background:"#080f08",border:"1px solid #1a2e1a",borderRadius:10,
                  padding:"10px 12px",color:"#8ab88a",fontSize:14,boxSizing:"border-box",outline:"none",fontFamily:"inherit"}}/>
            </div>
          ))}
          {/* batch selector if adding to batch */}
          {(addType==="batch"||editModal?.batchId) && batches.length>0 && (
            <div style={{marginBottom:11}}>
              <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:3}}>ব্যাচ</label>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {batches.map(b=>(
                  <button key={b.id} onClick={()=>setSForm(f=>({...f,batchId:b.id}))}
                    style={{padding:"6px 12px",borderRadius:8,cursor:"pointer",fontFamily:"inherit",fontSize:12,
                      border:`1px solid ${sForm.batchId===b.id?"#16a34a":"#1a2e1a"}`,
                      background:sForm.batchId===b.id?"#16a34a22":"#0a140a",
                      color:sForm.batchId===b.id?"#4ade80":"#3a5a3a"}}>
                    {b.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button onClick={saveStudent}
            style={{width:"100%",padding:14,background:"linear-gradient(135deg,#16a34a,#22c55e)",
              color:"#fff",border:"none",borderRadius:12,fontWeight:800,cursor:"pointer",fontSize:15,fontFamily:"inherit"}}>
            {editModal?"আপডেট করুন":"যোগ করুন"}
          </button>
        </BottomSheet>
      )}

      {/* ══ Add/Edit Batch Sheet ══ */}
      {batchModal && (
        <BottomSheet title={batchModal==="new"?"নতুন ব্যাচ":"ব্যাচ সম্পাদনা"} onClose={()=>setBatchModal(null)}>
          {[["name","ব্যাচের নাম * (যেমন: Class 9, Morning Batch)"],["subject","বিষয়"],["fee","প্রতি ছাত্র ফি (ডিফল্ট)"]].map(([k,l])=>(
            <div key={k} style={{marginBottom:12}}>
              <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:3}}>{l}</label>
              <input value={bForm[k]} onChange={e=>setBForm(f=>({...f,[k]:e.target.value}))}
                type={k==="fee"?"number":"text"}
                style={{width:"100%",background:"#080f08",border:"1px solid #1a2e1a",borderRadius:10,
                  padding:"10px 12px",color:"#8ab88a",fontSize:14,boxSizing:"border-box",outline:"none",fontFamily:"inherit"}}/>
            </div>
          ))}
          <button onClick={saveBatch}
            style={{width:"100%",padding:14,background:"linear-gradient(135deg,#16a34a,#22c55e)",
              color:"#fff",border:"none",borderRadius:12,fontWeight:800,cursor:"pointer",fontSize:15,fontFamily:"inherit"}}>
            {batchModal==="new"?"ব্যাচ তৈরি করুন":"আপডেট করুন"}
          </button>
        </BottomSheet>
      )}

      {/* ══ Pay Sheet ══ */}
      {payModal && (
        <BottomSheet title={`${payModal.name} — পেমেন্ট`} onClose={()=>setPayModal(null)}>
          <div style={{marginBottom:11}}>
            <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:3}}>মাস</label>
            <input type="month" value={payMonth} onChange={e=>setPayMonth(e.target.value)}
              style={{width:"100%",background:"#080f08",border:"1px solid #1a2e1a",borderRadius:10,
                padding:"10px 12px",color:"#8ab88a",fontSize:14,boxSizing:"border-box",outline:"none",fontFamily:"inherit"}}/>
          </div>
          <div style={{marginBottom:14}}>
            <label style={{fontSize:11,color:"#3a5a3a",display:"block",marginBottom:3}}>নোট</label>
            <input value={payNote} onChange={e=>setPayNote(e.target.value)} placeholder="যেমন: অর্ধেক"
              style={{width:"100%",background:"#080f08",border:"1px solid #1a2e1a",borderRadius:10,
                padding:"10px 12px",color:"#8ab88a",fontSize:14,boxSizing:"border-box",outline:"none",fontFamily:"inherit"}}/>
          </div>
          <div style={{background:"#080f08",borderRadius:10,padding:"9px 13px",marginBottom:13,fontSize:13,color:"#3a5a3a"}}>
            পরিমাণ: <strong style={{color:"#e8a838"}}>{fm(payModal.fee)}</strong>
          </div>
          <button onClick={markPaid}
            style={{width:"100%",padding:14,background:"linear-gradient(135deg,#16a34a,#22c55e)",
              color:"#fff",border:"none",borderRadius:12,fontWeight:800,cursor:"pointer",fontSize:15,fontFamily:"inherit"}}>
            ✓ পরিশোধ হিসেবে চিহ্নিত করুন
          </button>
        </BottomSheet>
      )}
    </div>
  );
}


// ── AI Screen ─────────────────────────────────────────────────────────
function AIScreen({ apiKey, aiProvider, proxyUrl, onGoSettings }) {
  const [txns]       = useLS("hisab_txns",[]);
  const [students]   = useLS("hisab_students",[]);
  const [customCats] = useLS("hisab_custom_cats",[]);
  const [msgs, setMsgs] = useState([]);
  const [q, setQ]       = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef();
  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:"smooth"}); },[msgs,loading]);
  const allCats = [...DEFAULT_CATS, ...customCats];

  const ctx = () => {
    const active=students.filter(s=>s.active);
    const mt=txns.filter(t=>t.date?.slice(0,7)===THIS_MONTH);
    const inc=mt.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0);
    const exp=mt.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
    const cats=allCats.map(c=>({c:c.label,v:mt.filter(t=>t.type==="expense"&&t.category===c.id).reduce((a,t)=>a+t.amount,0)})).filter(x=>x.v>0);
    const unpaid=active.filter(s=>!s.payments.find(p=>p.month===THIS_MONTH));
    return `আপনি একজন বাংলাদেশী ব্যক্তির বন্ধুত্বপূর্ণ আর্থিক সহকারী। সহজ, সংক্ষিপ্ত বাংলায় উত্তর দিন।\n\nএই মাস (${mlabel(THIS_MONTH)}):\nআয়: ৳${inc} | খরচ: ৳${exp} | সঞ্চয়: ৳${inc-exp}\nখরচ: ${cats.map(x=>`${x.c}(৳${x.v})`).join(", ")||"কিছু নেই"}\nছাত্র: ${active.length} সক্রিয়, বাকি: ${unpaid.map(s=>s.name).join(", ")||"কেউ না"}\nমোট: ${txns.length}টি লেনদেন`;
  };

  const ask = async () => {
    if(!q.trim()||loading) return;
    const uq=q.trim(); setQ("");
    setMsgs(p=>[...p,{r:"user",t:uq}]);
    setLoading(true);
    try {
      const history=msgs.map(m=>({role:m.r==="user"?"user":"assistant",content:m.t}));
      let reply="";
      if(aiProvider==="gemini") {
        const gemHist=history.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}));
        const geminiUrl = proxyUrl
          ? proxyUrl.replace(/\/+$/, '') + '/api/gemini'
          : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
        const res=await fetch(geminiUrl,
          {method:"POST",headers:{"Content-Type":"application/json",...(proxyUrl?{"x-gemini-key":apiKey}:{})},
            body:JSON.stringify({
              system_instruction:{parts:[{text:ctx()}]},
              contents:[...gemHist,{role:"user",parts:[{text:uq}]}],
              generationConfig:{maxOutputTokens:800}
            })});
        const data=await res.json();
        if(data.error) throw new Error(data.error.message);
        reply=data.candidates?.[0]?.content?.parts?.[0]?.text||"উত্তর পাওয়া যায়নি।";
      } else if(aiProvider==="grok") {
        const grokUrl = proxyUrl
          ? proxyUrl.replace(/\/+$/, '') + '/api/gemini'
          : "https://api.x.ai/v1/chat/completions";
        const grokHeaders = {"Content-Type":"application/json"};
        if(proxyUrl) { grokHeaders["x-provider"]="grok"; grokHeaders["x-grok-key"]=apiKey; }
        else { grokHeaders["Authorization"]=`Bearer ${apiKey}`; }
        const res=await fetch(grokUrl,{
          method:"POST",
          headers:grokHeaders,
          body:JSON.stringify({
            model:"grok-3-mini",
            messages:[{role:"system",content:ctx()},...history.map(m=>({role:m.role,content:m.content})),{role:"user",content:uq}],
            max_tokens:800
          })
        });
        const data=await res.json();
        if(data.error) throw new Error(data.error.message);
        reply=data.choices?.[0]?.message?.content||"উত্তর পাওয়া যায়নি।";
      } else {
        const res=await fetch("https://api.anthropic.com/v1/messages",{
          method:"POST",
          headers:{"Content-Type":"application/json","x-api-key":apiKey},
          body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:800,system:ctx(),
            messages:[...history,{role:"user",content:uq}]})
        });
        const data=await res.json();
        if(data.error) throw new Error(data.error.message);
        reply=data.content?.map(b=>b.text||"").join("")||"উত্তর পাওয়া যায়নি।";
      }
      setMsgs(p=>[...p,{r:"ai",t:reply}]);
    } catch(e) {
      setMsgs(p=>[...p,{r:"ai",t:`সমস্যা: ${e.message||"সংযোগ ত্রুটি"}`}]);
    }
    setLoading(false);
  };

  const quick=["এই মাসে কোথায় বেশি খরচ?","কোন ছাত্রদের বেতন বাকি?","সঞ্চয় কেমন?","খরচ কমানোর পরামর্শ দাও"];
  const providerLabel = aiProvider==="gemini" ? "Gemini" : aiProvider==="grok" ? "Grok" : "Claude";

  if (!apiKey) return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
      height:"calc(100vh - 160px)",textAlign:"center",padding:"0 24px"}}>
      <div style={{fontSize:48,marginBottom:16}}>🔑</div>
      <div style={{fontSize:16,fontWeight:800,color:"#8ad88a",marginBottom:8}}>API Key দরকার</div>
      <div style={{fontSize:13,color:"#3a5a3a",lineHeight:1.7,marginBottom:24}}>
        AI বিশ্লেষক চালু করতে Settings থেকে<br/>
        Gemini বা Anthropic API key দিন।
      </div>
      <button onClick={onGoSettings}
        style={{padding:"12px 28px",background:"linear-gradient(135deg,#16a34a,#22c55e)",
          color:"#fff",border:"none",borderRadius:12,fontWeight:800,fontSize:14,
          cursor:"pointer",fontFamily:"inherit",boxShadow:"0 4px 16px #16a34a44"}}>
        ⚙️ Settings খুলুন
      </button>
    </div>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 152px)"}}>
      <div style={{flex:1,overflowY:"auto",paddingBottom:8}}>
        {msgs.length===0&&(
          <div>
            <div style={{textAlign:"center",padding:"20px 0 14px"}}>
              <div style={{width:56,height:56,borderRadius:"50%",background:"#0a140a",border:"1px solid #1a2e1a",
                margin:"0 auto 10px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26}}>🤖</div>
              <div style={{fontSize:14,fontWeight:800,color:"#8ad88a",marginBottom:2}}>AI বিশ্লেষক</div>
              <div style={{fontSize:11,color:"#3a5a3a",marginBottom:3}}>চালু আছে: {providerLabel} ✓</div>
              <div style={{fontSize:12,color:"#2a4a2a"}}>আপনার হিসাবের যেকোনো প্রশ্ন করুন</div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
              {quick.map((qq,i)=>(
                <button key={i} onClick={()=>setQ(qq)}
                  style={{background:"#0a140a",border:"1px solid #1a2e1a",borderRadius:12,padding:"11px 10px",
                    color:"#3a5a3a",fontSize:12,cursor:"pointer",textAlign:"left",lineHeight:1.6,fontFamily:"inherit"}}>
                  {qq}
                </button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m,i)=>(
          <div key={i} style={{marginBottom:10,display:"flex",justifyContent:m.r==="user"?"flex-end":"flex-start"}}>
            <div style={{maxWidth:"85%",padding:"10px 14px",fontSize:13,lineHeight:1.75,
              borderRadius:14,borderBottomRightRadius:m.r==="user"?2:14,borderBottomLeftRadius:m.r==="ai"?2:14,
              background:m.r==="user"?"#16a34a33":"#0a140a",
              border:`1px solid ${m.r==="user"?"#16a34a44":"#1a2e1a"}`,
              color:m.r==="user"?"#8ad88a":"#6a8a6a"}}>
              {m.t}
            </div>
          </div>
        ))}
        {loading&&<div style={{display:"flex",gap:5,padding:"8px 14px"}}>
          {[0,1,2].map(i=><div key={i} style={{width:7,height:7,borderRadius:"50%",background:"#16a34a",animation:`dot .9s ${i*.2}s ease-in-out infinite`}}/>)}
        </div>}
        <div ref={endRef}/>
      </div>
      <div style={{display:"flex",gap:8,paddingTop:10,borderTop:"1px solid #1a2e1a"}}>
        <input value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==="Enter"&&ask()}
          placeholder="প্রশ্ন করুন…"
          style={{flex:1,background:"#0a140a",border:"1px solid #1a2e1a",borderRadius:12,
            padding:"11px 14px",color:"#8ab88a",fontSize:14,outline:"none",fontFamily:"inherit"}}/>
        <button onClick={ask} disabled={loading}
          style={{padding:"11px 18px",borderRadius:12,border:"none",fontWeight:800,fontSize:15,fontFamily:"inherit",
            cursor:loading?"not-allowed":"pointer",
            background:loading?"#0a140a":"linear-gradient(135deg,#16a34a,#22c55e)",
            color:loading?"#1a2e1a":"#fff"}}>➤</button>
      </div>
    </div>
  );
}

// ── Settings Screen ───────────────────────────────────────────────────
function SettingsScreen({ apiKey, aiProvider, proxyUrl, onSave }) {
  const [provider, setProvider] = useState(aiProvider||"anthropic");
  const [key, setKey]       = useState(apiKey||"");
  const [proxy, setProxy]   = useState(proxyUrl||"");
  const [show, setShow]     = useState(false);
  const [saved, setSaved]   = useState(false);
  const [txns, setTxns]     = useLS("hisab_txns",[]);
  const [students, setStudents] = useLS("hisab_students",[]);
  const [customCats, setCustomCats] = useLS("hisab_custom_cats",[]);

  const save = () => {
    onSave(key.trim(), provider, proxy.trim());
    setSaved(true);
    setTimeout(()=>setSaved(false), 2000);
  };
  const clearAll = () => {
    if(window.confirm("সব ডেটা মুছে ফেলবেন?")) {
      setTxns([]); setStudents([]); setCustomCats([]);
    }
  };

  const providers = [
    { id:"anthropic", name:"Claude (Anthropic)", color:"#e8a838",
      placeholder:"sk-ant-api03-…",
      desc:"console.anthropic.com থেকে নিন। নতুনদের $5 free credit।",
      steps:["console.anthropic.com যান","Account তৈরি করুন","API Keys মেনুতে যান","Create Key চাপুন","Key copy করুন"] },
    { id:"gemini", name:"Gemini (Google)", color:"#4a9eff",
      placeholder:"AIza…",
      desc:"aistudio.google.com থেকে নিন। সম্পূর্ণ বিনামূল্যে! Vercel proxy URL-ও দিন।",
      steps:["aistudio.google.com যান","Google account দিয়ে login করুন",'"Get API key" চাপুন',"Key copy করুন","Vercel proxy deploy করুন (নিচে দেখুন)"] },
    { id:"grok", name:"Grok (xAI)", color:"#a78bfa",
      placeholder:"xai-…",
      desc:"console.x.ai থেকে নিন। Free tier আছে। Proxy লাগবে না!",
      steps:['console.x.ai যান',"X/Twitter account দিয়ে login করুন",'"API Keys" এ যান','"Create API Key" চাপুন',"Key copy করুন"] },
  ];
  const cur = providers.find(p=>p.id===provider);

  return (
    <div style={{paddingBottom:100}}>

      {/* Provider selector */}
      <div style={{background:"#0a140a",border:"1px solid #1a2e1a",borderRadius:16,padding:16,marginBottom:14}}>
        <div style={{fontSize:13,fontWeight:800,color:"#8ad88a",marginBottom:12}}>🤖 AI Provider বেছে নিন</div>
        <div style={{display:"flex",gap:8}}>
          {providers.map(p=>(
            <button key={p.id} onClick={()=>{setProvider(p.id);setKey("");}}
              style={{flex:1,padding:"12px 8px",borderRadius:12,cursor:"pointer",fontFamily:"inherit",
                border:`2px solid ${provider===p.id?p.color:"#1a2e1a"}`,
                background:provider===p.id?p.color+"18":"#080f08",
                display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
              <span style={{fontSize:20}}>{p.id==="gemini"?"✨":p.id==="grok"?"⚡":"🟠"}</span>
              <span style={{fontSize:11,fontWeight:800,color:provider===p.id?p.color:"#3a5a3a",textAlign:"center",lineHeight:1.3}}>{p.name}</span>
              {(p.id==="gemini"||p.id==="grok")&&<span style={{fontSize:9,color:"#4ade80",fontWeight:700}}>FREE</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Key input */}
      <div style={{background:"#0a140a",border:`1px solid ${cur.color}33`,borderRadius:16,padding:16,marginBottom:14}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
          <span style={{fontSize:20}}>🔑</span>
          <span style={{fontSize:14,fontWeight:800,color:cur.color}}>{cur.name} API Key</span>
          {apiKey && aiProvider===provider && (
            <Chip bg={cur.color+"22"} color={cur.color} border={cur.color+"66"}>✓ সেট আছে</Chip>
          )}
        </div>

        <div style={{fontSize:12,color:"#3a5a3a",lineHeight:1.7,marginBottom:12}}>{cur.desc}</div>

        <div style={{position:"relative",marginBottom:10}}>
          <input type={show?"text":"password"} value={key} onChange={e=>setKey(e.target.value)}
            placeholder={cur.placeholder}
            style={{width:"100%",background:"#060e06",border:`1px solid ${cur.color}44`,borderRadius:10,
              padding:"11px 44px 11px 12px",color:"#8ab88a",fontSize:13,outline:"none",
              fontFamily:"monospace",boxSizing:"border-box"}}/>
          <button onClick={()=>setShow(v=>!v)}
            style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",
              background:"none",border:"none",cursor:"pointer",fontSize:16,color:"#3a5a3a"}}>
            {show?"🙈":"👁️"}
          </button>
        </div>

        {/* Proxy URL — only for Gemini */}
        {provider==="gemini" && (
          <div style={{marginTop:12,padding:12,background:"#060e06",borderRadius:10,border:"1px solid #4a9eff33"}}>
            <label style={{fontSize:11,color:"#4a9eff",display:"block",marginBottom:6,fontWeight:700}}>
              🔗 Vercel Proxy URL (Gemini এর জন্য দরকার)
            </label>
            <input value={proxy} onChange={e=>setProxy(e.target.value)}
              placeholder="https://your-proxy.vercel.app"
              style={{width:"100%",background:"#0a140a",border:"1px solid #4a9eff44",borderRadius:9,
                padding:"9px 12px",color:"#8ab88a",fontSize:13,outline:"none",
                fontFamily:"monospace",boxSizing:"border-box"}}/>
            {!proxy && <div style={{fontSize:10,color:"#3a5a7a",marginTop:5}}>
              ⚠️ Proxy ছাড়া Gemini browser থেকে কাজ করবে না
            </div>}
            {proxy && <div style={{fontSize:10,color:"#4ade80",marginTop:5}}>✓ Proxy সেট আছে</div>}
          </div>
        )}

        <button onClick={save}
          style={{width:"100%",padding:12,marginTop:12,borderRadius:11,border:"none",cursor:"pointer",
            fontWeight:800,fontSize:14,fontFamily:"inherit",transition:"background .3s",
            background:saved?"#166034":`linear-gradient(135deg,${cur.color},${cur.color}cc)`,
            color:"#fff",boxShadow:`0 3px 14px ${cur.color}33`}}>
          {saved?"✓ সেভ হয়েছে!":"💾 Save করুন"}
        </button>

        {apiKey && (
          <button onClick={()=>{setKey("");onSave("",provider);}}
            style={{width:"100%",padding:10,marginTop:8,borderRadius:11,border:"1px solid #7f1d1d",
              cursor:"pointer",fontWeight:700,fontSize:12,fontFamily:"inherit",background:"none",color:"#f87171"}}>
            🗑 Key মুছুন
          </button>
        )}
      </div>

      {/* Steps guide */}
      <div style={{background:"#0a140a",border:"1px solid #1a2e1a",borderRadius:16,padding:16,marginBottom:14}}>
        <div style={{fontSize:13,fontWeight:800,color:"#8ad88a",marginBottom:10}}>📖 {cur.name} Key কীভাবে পাবেন?</div>
        {cur.steps.map((t,i)=>(
          <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",marginBottom:8}}>
            <div style={{width:22,height:22,borderRadius:"50%",flexShrink:0,
              background:cur.color+"22",border:`1px solid ${cur.color}44`,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:11,color:cur.color,fontWeight:800}}>
              {["১","২","৩","৪","৫"][i]}
            </div>
            <span style={{fontSize:12,color:"#4a6a4a",lineHeight:1.5,paddingTop:2}}>{t}</span>
          </div>
        ))}
      </div>

      {/* Data stats */}
      <div style={{background:"#0a140a",border:"1px solid #1a2e1a",borderRadius:16,padding:16,marginBottom:14}}>
        <div style={{fontSize:13,fontWeight:800,color:"#8ad88a",marginBottom:12}}>📊 আপনার ডেটা</div>
        {[["💸","লেনদেন",txns.length+"টি"],["👥","ছাত্র",students.length+"জন"],["🏷️","কাস্টম ক্যাটাগরি",customCats.length+"টি"]].map(([ic,l,v])=>(
          <div key={l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
            padding:"8px 0",borderBottom:"1px solid #0d180d"}}>
            <span style={{fontSize:13,color:"#4a6a4a"}}>{ic} {l}</span>
            <span style={{fontSize:13,fontWeight:700,color:"#8ad88a"}}>{v}</span>
          </div>
        ))}
        <button onClick={clearAll}
          style={{width:"100%",marginTop:12,padding:10,borderRadius:10,border:"1px solid #7f1d1d",
            cursor:"pointer",fontWeight:700,fontSize:12,fontFamily:"inherit",background:"none",color:"#f87171"}}>
          ⚠️ সব ডেটা মুছুন
        </button>
      </div>

      <div style={{textAlign:"center",padding:"4px 0 16px"}}>
        <div style={{fontSize:11,color:"#1a3a1a"}}>হিসাব v1.0</div>
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("finance");
  const [apiKey,     setApiKeyState]     = useLS("hisab_api_key","");
  const [aiProvider, setAiProviderState] = useLS("hisab_ai_provider","anthropic");
  const [proxyUrl,   setProxyUrlState]   = useLS("hisab_proxy_url","");

  const saveSettings = (key, prov, proxy) => {
    setApiKeyState(key);
    setAiProviderState(prov);
    setProxyUrlState(proxy||"");
  };

  const tabs=[
    {id:"finance", icon:"💸", label:"হিসাব"},
    {id:"students",icon:"👥", label:"ছাত্র"},
    {id:"ai",      icon:"🤖", label:"AI"},
    {id:"settings",icon:"⚙️", label:"Settings"},
  ];

  const providerColor = aiProvider==="gemini" ? "#4a9eff" : aiProvider==="grok" ? "#a78bfa" : "#e8a838";

  return (
    <div style={{background:"#060e06",minHeight:"100vh",color:"#8ab88a",
      fontFamily:"'Hind Siliguri',sans-serif",maxWidth:430,margin:"0 auto"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700;800&display=swap');
        @keyframes dot{0%,100%{opacity:.2;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}}
        input[type=date]::-webkit-calendar-picker-indicator,
        input[type=month]::-webkit-calendar-picker-indicator{filter:invert(.4) sepia(1) hue-rotate(90deg) brightness(.8)}
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1a2e1a;border-radius:3px}
        input[type=number]::-webkit-inner-spin-button{opacity:0}
      `}</style>

      {/* Header */}
      <div style={{padding:"12px 14px 0",display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:2}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:34,height:34,borderRadius:10,background:"linear-gradient(135deg,#16a34a,#22c55e)",
            display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,
            boxShadow:"0 2px 10px #16a34a44"}}>📒</div>
          <div>
            <div style={{fontSize:16,fontWeight:800,color:"#8ad88a",letterSpacing:-.3}}>হিসাব</div>
            <div style={{fontSize:9,color:"#2a4a2a"}}>আপনার আর্থিক সঙ্গী</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:5,cursor:"pointer"}} onClick={()=>setTab("settings")}>
          <div style={{width:7,height:7,borderRadius:"50%",
            background:apiKey?providerColor:"#f87171",
            boxShadow:apiKey?`0 0 6px ${providerColor}`:"0 0 6px #f87171"}}/>
          <span style={{fontSize:10,color:apiKey?providerColor:"#f87171"}}>
            {apiKey?(aiProvider==="gemini"?"Gemini ✓":aiProvider==="grok"?"Grok ✓":"Claude ✓"):"AI বন্ধ"}
          </span>
        </div>
      </div>

      <div style={{padding:"8px 14px 0"}}>
        {tab==="finance"  && <FinanceScreen/>}
        {tab==="students" && <StudentsScreen/>}
        {tab==="ai"       && <AIScreen apiKey={apiKey} aiProvider={aiProvider} proxyUrl={proxyUrl} onGoSettings={()=>setTab("settings")}/>}
        {tab==="settings" && <SettingsScreen apiKey={apiKey} aiProvider={aiProvider} proxyUrl={proxyUrl} onSave={saveSettings}/>}
      </div>

      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
        width:"100%",maxWidth:430,background:"#060e06",borderTop:"1px solid #0f1f0f",
        display:"flex",zIndex:150}}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)}
            style={{flex:1,padding:"10px 0 14px",background:"none",border:"none",cursor:"pointer",
              fontFamily:"inherit",display:"flex",flexDirection:"column",alignItems:"center",gap:2,
              color:tab===t.id?"#4ade80":"#1a3a1a",transition:"color .2s",position:"relative"}}>
            <span style={{fontSize:20}}>{t.icon}</span>
            <span style={{fontSize:10,fontWeight:700}}>{t.label}</span>
            {tab===t.id&&<div style={{width:16,height:2,background:"#4ade80",borderRadius:2,marginTop:1}}/>}
            {t.id==="settings"&&!apiKey&&(
              <div style={{position:"absolute",top:8,right:"22%",width:7,height:7,borderRadius:"50%",background:"#f87171"}}/>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
