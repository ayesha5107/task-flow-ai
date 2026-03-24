export default function Loading() {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', flexDirection:'column', gap:12 }}>
      <div style={{ display:'flex', gap:6 }}>
        {[0,1,2].map(i => (
          <div key={i} style={{ width:8, height:8, borderRadius:'50%', background:'var(--neural)', animation:'ai-pulse 1.4s ease infinite', animationDelay:`${i*0.35}s`, boxShadow:'0 0 8px var(--neural)' }}/>
        ))}
      </div>
      <p style={{ fontSize:13, color:'var(--muted)' }}>Loading Kanban...</p>
    </div>
  )
}
