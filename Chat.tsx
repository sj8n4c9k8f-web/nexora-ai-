 "use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, Mic, Paperclip, Send, Sparkles, Plus, Menu, Copy, Volume2 } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string; id: string };
export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(false);
  const [notice, setNotice] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text, id: crypto.randomUUID() }];
    setMessages(next); setInput(""); setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next.map(({role,content}) => ({role,content})) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось получить ответ");
      setMessages([...next, { role: "assistant", content: data.answer, id: crypto.randomUUID() }]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Ошибка соединения");
    } finally { setBusy(false); inputRef.current?.focus(); }
  }

  function startVoice() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { setNotice("Распознавание речи не поддерживается этим браузером. Попробуй Chrome или Safari."); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = "ru-RU"; recognition.interimResults = false;
    recognition.onresult = (event: any) => setInput(event.results[0][0].transcript);
    recognition.onerror = () => setNotice("Не удалось распознать речь. Проверь разрешение микрофона.");
    recognition.start(); setVoice(true); recognition.onend = () => setVoice(false);
  }

  function speak(text: string) {
    if (!("speechSynthesis" in window)) { setNotice("Озвучивание не поддерживается браузером."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = "ru-RU"; utterance.rate = 1;
    const voices = window.speechSynthesis.getVoices();
    const russian = voices.find(v => v.lang.toLowerCase().startsWith("ru"));
    if (russian) utterance.voice = russian;
    window.speechSynthesis.speak(utterance);
  }

  return <main className="shell">
    <aside className="sidebar"><div className="brand"><div className="logo">N</div><div><b>NEXORA</b><small>AI ASSISTANT</small></div></div><button className="newChat" onClick={() => {setMessages([]);setNotice("");}}> <Plus size={17}/> Новый чат</button><div className="sideLabel">РАБОЧЕЕ ПРОСТРАНСТВО</div><div className="sideItem"><Bot size={17}/> ИИ-помощник</div><div className="sideBottom">NEXORA AI · Версия 1.0</div></aside>
    <section className="main"><header className="topbar"><button className="mobileMenu" aria-label="Меню"><Menu/></button><div><strong>NEXORA AI</strong><span className="online"><i/> Онлайн</span></div><button className="avatar" aria-label="Профиль">N</button></header>
      <div className="messages" ref={listRef}>
        {messages.length === 0 ? <div className="welcome"><div className="welcomeIcon"><Sparkles size={27}/></div><h1>Будущее начинается<br/><em>с разговора.</em></h1><p>Я NEXORA — твой интеллектуальный помощник.<br/>Задай вопрос, и мы начнём.</p><div className="suggestions">{["Объясни сложную тему простыми словами","Помоги написать письмо","Придумай идею для проекта"].map(s=><button key={s} onClick={()=>setInput(s)}>{s}<span>↗</span></button>)}</div></div> : messages.map(m=><article className={`message ${m.role}`} key={m.id}><div className="msgAvatar">{m.role==="assistant" ? <Bot size={18}/> : "Я"}</div><div className="msgBody"><div className="msgName">{m.role==="assistant"?"NEXORA":"Вы"}</div><div className="msgText">{m.content}</div>{m.role==="assistant"&&<div className="msgActions"><button onClick={()=>navigator.clipboard.writeText(m.content)} title="Копировать"><Copy size={15}/></button><button onClick={()=>speak(m.content)} title="Озвучить"><Volume2 size={15}/></button></div>}</div></article>)}
        {busy&&<div className="typing"><span/><span/><span/> NEXORA думает...</div>}
      </div>
      {notice&&<div className="notice" role="status">{notice}</div>}
      <form className="composer" onSubmit={send}><div className="inputWrap"><button type="button" className="toolBtn" aria-label="Прикрепить файл" onClick={()=>setNotice("Загрузка и анализ файлов будут подключены следующим этапом.")}><Paperclip size={19}/></button><textarea ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}} placeholder="Спроси что-нибудь у NEXORA..." rows={1}/><button type="button" className={`toolBtn ${voice?"active":""}`} onClick={startVoice} aria-label="Голосовой ввод"><Mic size={19}/></button><button className="sendBtn" type="submit" disabled={!input.trim()||busy} aria-label="Отправить"><Send size={18}/></button></div><div className="disclaimer">NEXORA AI может ошибаться. Проверяй важную информацию.</div></form>
    </section>
  </main>;
}