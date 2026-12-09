import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, LifeBuoy, MessageCircle, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  route?: string;
  routeLabel?: string;
}

interface PredefinedReply {
  text: string;
  route?: string;
  routeLabel?: string;
}

const QUICK_TOPICS = [
  'How to report a missing person?',
  'How to report a found person?',
  'Emergency rescue & disasters',
  'Lost vehicles or belongings'
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'Welcome to SUNLIGHT Help. Ask me how to use the app, report missing or found persons, request emergency rescue support, or recover lost belongings.'
};

function getChatbotReply(rawInput: string): PredefinedReply {
  const q = rawInput.trim().toLowerCase();

  if (!q) {
    return {
      text: 'Please enter a question about SUNLIGHT disaster rescue, missing persons, found persons, emergency requests, or lost belongings.'
    };
  }

  if (/^(hi|hello|hey|help|start|guide|how to use|what can you do)\b/.test(q) || q.includes('use this app') || q.includes('use the app')) {
    return {
      text: 'You can use SUNLIGHT to report missing or found people, browse active disaster zones, run the matching engine, and register lost or found vehicles and belongings. Pick a quick topic below or ask a specific question.',
      route: '/dashboard',
      routeLabel: 'Open Command Dashboard'
    };
  }

  if (q.includes('missing') || q.includes('lost person') || q.includes('disappear') || q.includes('family member') || q.includes('someone is gone')) {
    return {
      text: 'To report a missing person: open "Report Missing", select the disaster event, enter their full name, approximate age, clothing description, last known location, and upload a photo if available. Your private phone/email stays protected.',
      route: '/report-missing',
      routeLabel: 'Report Missing Person'
    };
  }

  if (q.includes('found person') || q.includes('rescued') || q.includes('survivor') || q.includes('shelter') || q.includes('hospital') || q.includes('unidentified')) {
    return {
      text: 'To report a found or rescued individual: open "Report Found", enter the rescue location, hospital or shelter name, approximate name/age, clothing details, and medical condition. Verified responders can then confirm matches.',
      route: '/report-found',
      routeLabel: 'Report Found Person'
    };
  }

  if (q.includes('belonging') || q.includes('vehicle') || q.includes('car') || q.includes('bike') || q.includes('motorcycle') || q.includes('document') || q.includes('pet') || q.includes('bag') || q.includes('wallet') || q.includes('phone') || q.includes('plate') || q.includes('asset')) {
    return {
      text: 'To report or search lost vehicles, documents, pets, or personal belongings: open "Report Asset" to submit details (including license plate or serial details) or browse "Lost & Found Assets".',
      route: '/report-asset',
      routeLabel: 'Report Belonging / Vehicle'
    };
  }

  if (q.includes('rescue') || q.includes('emergency') || q.includes('disaster') || q.includes('flood') || q.includes('earthquake') || q.includes('fire') || q.includes('cyclone') || q.includes('landslide') || q.includes('tsunami') || q.includes('volunteer') || q.includes('task')) {
    return {
      text: 'For active emergencies and rescue coordination: check "Disasters" for active hazard zones and shelter updates, or visit "Volunteers & Tasks" to register as a field volunteer and view assigned rescue requests. In immediate life-threatening danger, always contact local emergency services first.',
      route: '/disasters',
      routeLabel: 'View Active Disasters'
    };
  }

  if (q.includes('search') || q.includes('match') || q.includes('find') || q.includes('status') || q.includes('track') || q.includes('case')) {
    return {
      text: 'Use "Unified Search" to look up people, rescued individuals, vehicles, or case IDs across all records. Use "Matching Engine" to scan for potential attribute overlaps between missing and found reports.',
      route: '/search',
      routeLabel: 'Open Unified Search'
    };
  }

  if (q.includes('account') || q.includes('sign in') || q.includes('login') || q.includes('register') || q.includes('password') || q.includes('restricted') || q.includes('privacy') || q.includes('notification') || q.includes('language')) {
    return {
      text: 'Public users can submit reports without an account, or create an account via Sign In to track updates and receive notifications. Confidential restricted recovery records are locked to verified responders and admins only.',
      route: '/login',
      routeLabel: 'Go to Sign In'
    };
  }

  return {
    text: 'I can only answer questions about SUNLIGHT disaster rescue—including reporting missing or found persons, emergency rescue requests, lost belongings/vehicles, and how to use the platform.'
  };
}

export const HelpChatbot: React.FC = () => {
  const { navigate } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: 'user',
      text: trimmed
    };
    const reply = getChatbotReply(trimmed);
    const botMsg: ChatMessage = {
      id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: 'bot',
      text: reply.text,
      route: reply.route,
      routeLabel: reply.routeLabel
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-20 lg:bottom-5 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="SUNLIGHT Rescue Assistant"
          className="w-[calc(100vw-2rem)] sm:w-96 max-h-[72vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        >
          <header className="bg-navy-900 text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-navy-800">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-lg bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
                <LifeBuoy className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold leading-tight">SUNLIGHT Guide</h2>
                <p className="text-[11px] text-slate-300">Rescue, missing & recovery help</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help chat"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white transition"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-orange-600 text-white rounded-br-sm'
                      : 'bg-white text-slate-700 border border-slate-200 rounded-bl-sm shadow-xs'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.sender === 'bot' && msg.route && msg.routeLabel && (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(msg.route!);
                        setOpen(false);
                      }}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 hover:underline"
                    >
                      <span>{msg.routeLabel}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => sendMessage(topic)}
                className="rounded-md bg-slate-100 hover:bg-orange-50 hover:text-orange-700 border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 transition"
              >
                {topic}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about reporting, rescue, or search..."
              aria-label="Ask SUNLIGHT Help"
              className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-orange-600 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="rounded-lg bg-orange-600 hover:bg-orange-700 text-white p-2 transition shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Rescue Help Chat' : 'Open Rescue Help Chat'}
        className="inline-flex items-center gap-2 rounded-full bg-navy-900 hover:bg-navy-800 text-white px-4 py-3 text-xs font-bold shadow-lg border border-orange-500/40 transition"
      >
        {open ? <X className="h-4 w-4 text-orange-400" /> : <MessageCircle className="h-4 w-4 text-orange-400" />}
        <span>{open ? 'Close Help' : 'Rescue Help'}</span>
      </button>
    </div>
  );
};
