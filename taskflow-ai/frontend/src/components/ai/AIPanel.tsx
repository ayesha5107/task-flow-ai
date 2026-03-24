'use client'
import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { RiRobot2Line, RiSendPlane2Line, RiCloseLine, RiSparklingLine } from 'react-icons/ri'
import { aiApi } from '@/lib/api'
import TextareaAutosize from 'react-textarea-autosize'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function AIPanel() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "👋 Hi! I'm your AI task assistant. I can help you create tasks, prioritize your work, plan projects, or just answer questions. What can I help you with today?" }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg: Message = { role: 'user', content: input.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await aiApi.chat({ messages: [...messages, userMsg].slice(-12) }) as any
      setMessages(prev => [...prev, { role: 'assistant', content: res.reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I'm having trouble connecting. Please try again." }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ width:0, opacity:0 }}
      animate={{ width:340, opacity:1 }}
      exit={{ width:0, opacity:0 }}
      transition={{ type:'spring', damping:30, stiffness:300 }}
      className="flex flex-col h-full border-l overflow-hidden"
      style={{ borderColor:'var(--border)', background:'var(--surface)', minWidth:340 }}>

      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b" style={{ borderColor:'var(--border)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background:'linear-gradient(135deg,rgba(163,230,203,.2),rgba(91,141,238,.2))', border:'1px solid rgba(163,230,203,.2)' }}>
          <RiRobot2Line size={16} style={{ color:'var(--neural)' }}/>
        </div>
        <div>
          <p style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:14, color:'var(--text)' }}>AI Assistant</p>
          <div className="flex items-center gap-1.5">
            <div className="ai-dot" style={{ width:5, height:5 }}/>
            <span style={{ fontSize:10, color:'var(--neural)', fontWeight:600 }}>Online · GPT-4o mini</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className="max-w-[88%] rounded-xl px-3.5 py-2.5"
              style={msg.role === 'user'
                ? { background:'rgba(163,230,203,.12)', border:'1px solid rgba(163,230,203,.2)', color:'var(--text)' }
                : { background:'var(--card)', border:'1px solid var(--border)', color:'var(--text)' }
              }>
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-1.5 mb-1.5">
                  <RiSparklingLine size={12} style={{ color:'var(--neural)' }}/>
                  <span style={{ fontSize:10, color:'var(--neural)', fontWeight:700 }}>TaskFlow AI</span>
                </div>
              )}
              <p style={{ fontSize:13, lineHeight:1.65, whiteSpace:'pre-wrap' }}>{msg.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="card px-4 py-3 flex items-center gap-2">
              <div className="ai-dot" style={{ width:6, height:6 }}/>
              <div className="ai-dot ai-dot-delayed" style={{ width:6, height:6 }}/>
              <div className="ai-dot ai-dot-delayed2" style={{ width:6, height:6 }}/>
            </div>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>

      {/* Input */}
      <div className="px-3 py-3 border-t" style={{ borderColor:'var(--border)' }}>
        <div className="flex gap-2 items-end">
          <TextareaAutosize
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); send(); }}}
            placeholder="Ask AI anything..."
            minRows={1}
            maxRows={4}
            className="input flex-1 text-sm resize-none"
            style={{ padding:'8px 12px', borderRadius:10 }}
          />
          <button className="btn btn-neural btn-sm" onClick={send} disabled={!input.trim() || loading}
            style={{ padding:'9px 11px', borderRadius:10, flexShrink:0 }}>
            <RiSendPlane2Line size={15}/>
          </button>
        </div>
        <p style={{ fontSize:10, color:'var(--dim)', textAlign:'center', marginTop:6 }}>
          Enter ↵ to send · Shift+Enter for newline
        </p>
      </div>
    </motion.div>
  )
}