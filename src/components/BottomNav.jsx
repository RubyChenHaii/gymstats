// BottomNav.jsx：從 GymReco 的 ui.jsx 抽出。外框、等分排列、icon 與文字的尺寸和間距保持原值。
// items：[{ id, label, svg(active) }]；tab：目前分頁的 id；setTab(id)
import { useC, fs } from "../theme.js";

export default function BottomNav({ items, tab, setTab }) {
  const C = useC();
  return (
    <nav style={{ display:"flex", background:C.card, borderTop:`1px solid ${C.sep}`, flexShrink:0 }}>
      {items.map(item => {
        const active = tab === item.id;
        return (
          <button key={item.id} type="button" aria-current={active ? "page" : undefined} onClick={() => setTab(item.id)}
            style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4, border:"none", background:"none", cursor:"pointer", padding:"10px 0 22px", position:"relative" }}>
            {active && <div style={{ position:"absolute", top:0, left:"50%", transform:"translateX(-50%)", width:20, height:2, borderRadius:1, background:C.blue }} />}
            {item.svg(active)}
            <span style={{ fontSize:fs(10), fontWeight:active?600:400, color:active?C.blue:C.label, letterSpacing:0.2 }}>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
