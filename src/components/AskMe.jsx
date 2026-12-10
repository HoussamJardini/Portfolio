import { useCallback, useEffect, useRef, useState } from 'react';
import { starters, topics, avatar } from '../data/assistant';
import { scrollToId } from '../hooks';

// "Ask me": a chat in the corner that answers questions about Houssam with
// text, figures, charts, pictures and trips to the right part of the page.
// The matcher (src/lib/askEngine.js, ~2 MB with its model) is fetched the
// first time someone hovers or opens the button, and runs in the browser.

let enginePromise = null;
const loadEngine = () => {
  enginePromise ||= import('../lib/askEngine').then((m) => m.createEngine());
  return enginePromise;
};

const LABEL = Object.fromEntries(topics.map((t) => [t.id, t.label]));
const BY_ID = Object.fromEntries(topics.map((t) => [t.id, t]));
const WORD_MS = 16;
const SECTION_NAME = { top: 'Home', lab: 'Lab', work: 'Work', index: 'Index', about: 'About', path: 'Path', method: 'Method', toolkit: 'Toolkit', contact: 'Contact' };

const Ico = ({ d, size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="ico">
    <path d={d} />
  </svg>
);
const I = {
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5',
  send: 'M21 3 10 14M21 3l-7 18-4-7-7-4 18-7z',
  close: 'M6 6l12 12M18 6 6 18',
  down: 'M12 5v14M6 13l6 6 6-6',
  arrow: 'M5 12h13M13 6l6 6-6 6',
  reset: 'M4 4v6h6M20 20v-6h-6M5.6 15A8 8 0 0 0 19 17M18.4 9A8 8 0 0 0 5 7',
};

// ---------------------------------------------------------------- blocks
function Num({ value }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const m = String(value).match(/^([^\d]*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!el || !m || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const [, pre, raw, post] = m;
    const target = parseFloat(raw.replace(/,/g, ''));
    const dec = (raw.split('.')[1] || '').length;
    const comma = raw.includes(',');
    let raf = 0;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 900);
      const v = target * (1 - (1 - k) ** 3);
      let s = v.toFixed(dec);
      if (comma) s = Number(s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      el.textContent = k >= 1 ? value : `${pre}${s}${post}`;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <b ref={ref}>{value}</b>;
}

function Block({ b, onOpen }) {
  if (b.type === 'stats' && b.items?.length) {
    return (
      <div className={`ab-stats n${Math.min(b.items.length, 4)}`}>
        {b.items.map(([v, l]) => (
          <div key={l}>
            <Num value={v} />
            <span>{l}</span>
          </div>
        ))}
      </div>
    );
  }
  if (b.type === 'bars') {
    return (
      <figure className="ab-bars">
        {b.title && <figcaption>{b.title}</figcaption>}
        {b.rows.map((r) => (
          <div key={r.label} className={`ab-bar ${r.mine ? 'mine' : ''}`}>
            <span className="ab-bar-l">{r.label}</span>
            <span className="ab-bar-t">
              <i style={{ '--w': Math.max(0.02, r.value / r.max) }} />
            </span>
            <span className="ab-bar-v">
              {r.display ?? `${r.value}${r.unit || ''}`}
            </span>
          </div>
        ))}
      </figure>
    );
  }
  if (b.type === 'image' && b.src) {
    return (
      <figure className={`ab-img ${b.portrait ? 'portrait' : ''} ${onOpen ? 'click' : ''}`} onClick={onOpen}>
        <img src={b.src} alt={b.caption || ''} loading="lazy" />
        {b.caption && <figcaption>{b.caption}</figcaption>}
      </figure>
    );
  }
  if (b.type === 'timeline') {
    return (
      <ol className="ab-tl">
        {b.items.map((it) => (
          <li key={it.when + it.what}>
            <span className="ab-tl-when">{it.when}</span>
            <b>{it.what}</b>
            <small>{it.where}</small>
          </li>
        ))}
      </ol>
    );
  }
  if (b.type === 'tags') {
    return (
      <div className="ab-tags">
        {b.groups
          .filter((g) => g.items?.length)
          .map((g) => (
            <div key={g.title}>
              <small>{g.title}</small>
              <ul>
                {g.items.map((x, i) => (
                  <li key={x} style={{ '--i': i }}>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
    );
  }
  return null;
}

// the text arrives word by word, the visuals after it
function Reveal({ text }) {
  const words = text.split(/(\s+)/);
  let n = 0;
  return (
    <p className="ab-text">
      {words.map((w, i) =>
        /^\s+$/.test(w) ? (
          w.includes('\n') ? <br key={i} /> : ' '
        ) : (
          <span key={i} style={{ '--d': `${Math.min(n++, 90) * WORD_MS}ms` }}>
            {w}
          </span>
        ),
      )}
    </p>
  );
}

// ---------------------------------------------------------------- chime
// A soft two-note "message received" sound, synthesised (no audio file).
// Browsers only allow sound once the visitor has interacted with the page,
// so before the first click or key press this stays silent.
let audioCtx = null;
function chime() {
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx ||= new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + 0.02;
    const out = audioCtx.createGain();
    out.gain.value = 0.16;
    out.connect(audioCtx.destination);
    [
      [880, 0],
      [1318.5, 0.11],
    ].forEach(([f, at]) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, t0 + at);
      g.gain.setValueAtTime(0, t0 + at);
      g.gain.linearRampToValueAtTime(1, t0 + at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + at + 0.45);
      o.connect(g).connect(out);
      o.start(t0 + at);
      o.stop(t0 + at + 0.5);
    });
  } catch {
    /* no sound is fine */
  }
}

// ---------------------------------------------------------------- chat
const greeting = () => ({
  id: 0,
  from: 'bot',
  text: "Hi, I'm Houssam's assistant. I run entirely in your browser. Ask me about his work, skills, background or availability, or tell me where to take you on the page.",
  next: starters.slice(0, 6),
});

export default function AskMe({ onOpenCase }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState('idle'); // idle | loading | ready | failed
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState(() => [greeting()]);
  const [text, setText] = useState('');
  const engine = useRef(null);
  const list = useRef(null);
  const input = useRef(null);
  const launcher = useRef(null);
  const nextId = useRef(1);
  // the hello bubble: 1 s after the intro, once per visit
  const [teaser, setTeaser] = useState('hidden'); // hidden | typing | shown
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (sessionStorage.getItem('ask-teased')) return undefined;
    const timers = [];
    const start = () => {
      timers.push(
        setTimeout(() => {
          if (openRef.current) return;
          sessionStorage.setItem('ask-teased', '1');
          setTeaser('typing');
          timers.push(
            setTimeout(() => {
              if (openRef.current) return;
              setTeaser('shown');
              chime();
            }, 900),
          );
          timers.push(setTimeout(() => setTeaser('hidden'), 14000));
        }, 1000),
      );
    };
    if (document.documentElement.classList.contains('intro-done')) start();
    else window.addEventListener('intro:done', start, { once: true });
    return () => {
      window.removeEventListener('intro:done', start);
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (open) setTeaser('hidden');
  }, [open]);

  const warm = useCallback(() => {
    if (engine.current) return;
    setState((s) => (s === 'idle' ? 'loading' : s));
    loadEngine()
      .then((e) => {
        engine.current = e;
        setState('ready');
      })
      .catch(() => setState('failed'));
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    warm();
    const id = setTimeout(() => input.current?.focus({ preventScroll: true }), 300);
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, warm]);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const last = el.querySelector('.ab-msg:last-of-type');
    // keep the start of a long answer in view rather than its end
    if (last && last.offsetHeight > el.clientHeight * 0.7) el.scrollTo({ top: last.offsetTop - 12, behavior: 'smooth' });
    else el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs, busy]);

  const go = useCallback((id) => {
    scrollToId(id);
    if (window.matchMedia('(max-width: 640px)').matches) setOpen(false);
  }, []);

  const toMsg = (t) => ({ from: 'bot', topic: t.id, text: t.a, show: t.show, go: t.go, open: t.open, links: t.links, next: t.next, nav: t.nav, muted: t.muted });

  const reply = useCallback(
    async (question, topicId) => {
      setBusy(true);
      try {
        const e = engine.current || (await loadEngine());
        engine.current = e;
        await new Promise((r) => setTimeout(r, 260 + Math.random() * 240));
        let msg;
        if (topicId) msg = toMsg(BY_ID[topicId]);
        else {
          const r = e.ask(question);
          if (r.kind === 'answer') msg = toMsg(r.topic);
          else if (r.kind === 'maybe') msg = { from: 'bot', text: "I'm not sure I got that. Did you mean one of these?", next: r.options.map((o) => o.id), muted: true };
          else msg = { from: 'bot', text: r.a, links: r.links, next: ['about', 'navigate'], muted: true };
        }
        msg.id = nextId.current++;
        setMsgs((m) => [...m, msg]);
        if (msg.nav) setTimeout(() => go(msg.nav), 500);
      } catch {
        setMsgs((m) => [...m, { id: nextId.current++, from: 'bot', text: "Sorry, I couldn't load. You can still reach Houssam from the Contact section.", go: [['Contact', 'contact']], muted: true }]);
      } finally {
        setBusy(false);
      }
    },
    [go],
  );

  const ask = (q, topicId) => {
    const clean = q.trim();
    if (!clean || busy) return;
    setMsgs((m) => [...m, { id: nextId.current++, from: 'you', text: clean }]);
    setText('');
    reply(clean, topicId);
  };

  const status = { idle: 'tap to wake me', loading: 'loading · 2 MB', ready: 'online · runs in your browser', failed: 'offline' }[state];

  return (
    <>
      <div className={`ask-teaser ${teaser}`} role="status" aria-live="polite" aria-hidden={teaser === 'hidden'}>
        <button
          className="ask-teaser-body"
          tabIndex={teaser === 'hidden' ? -1 : 0}
          onClick={() => {
            setTeaser('hidden');
            setOpen(true);
          }}
        >
          <span className="ask-teaser-face">
            <img src={avatar} alt="" />
          </span>
          <span className="ask-teaser-msg">
            <small>Houssam's assistant · now</small>
            {teaser === 'typing' ? (
              <span className="ab-typing" aria-label="Typing">
                <span />
                <span />
                <span />
              </span>
            ) : (
              <b>Hi 👋 Curious about Houssam's work, skills or availability? Ask me anything.</b>
            )}
          </span>
        </button>
        <button className="ask-teaser-x" tabIndex={teaser === 'hidden' ? -1 : 0} onClick={() => setTeaser('hidden')} aria-label="Dismiss">
          <Ico d={I.close} size={13} />
        </button>
      </div>
      <button
        ref={launcher}
        className={`ask-launch ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        onPointerEnter={warm}
        onFocus={warm}
        aria-expanded={open}
        aria-controls="ask-panel"
      >
        <span className="ask-launch-face">
          <img src={avatar} alt="" />
          <i />
        </span>
        <span className="ask-launch-txt">{open ? 'Close' : 'Ask me anything'}</span>
        <span className="ask-launch-ico">
          <Ico d={open ? I.close : I.spark} size={16} />
        </span>
      </button>

      <section id="ask-panel" className={`ask ${open ? 'is-open' : ''}`} aria-label="Ask about Houssam" aria-hidden={!open} inert={!open}>
        <div className="ask-glow" aria-hidden="true" />
        <header className="ask-head">
          <span className={`ask-face ${state}`}>
            <img src={avatar} alt="" />
          </span>
          <div className="ask-title">
            <b>Ask Houssam's assistant</b>
            <small>
              <i className={`ask-dot ${state}`} />
              {status}
            </small>
          </div>
          <button
            className="ask-x"
            onClick={() => {
              setMsgs([greeting()]);
              nextId.current = 1;
            }}
            aria-label="Start over"
            title="Start over"
          >
            <Ico d={I.reset} size={16} />
          </button>
          <button className="ask-x" onClick={() => setOpen(false)} aria-label="Close the chat">
            <Ico d={I.close} />
          </button>
        </header>

        <div className="ask-log" ref={list} data-lenis-prevent aria-live="polite">
          {msgs.map((m) => {
            const words = m.text ? m.text.split(/\s+/).length : 0;
            const after = `${Math.min(words, 90) * WORD_MS + 120}ms`;
            return (
              <div key={m.id} className={`ab-msg ${m.from} ${m.muted ? 'muted' : ''}`}>
                {m.from === 'bot' && (
                  <span className="ab-av" aria-hidden="true">
                    <img src={avatar} alt="" />
                  </span>
                )}
                <div className="ab-body">
                  {m.from === 'bot' ? <Reveal text={m.text} /> : <p className="ab-text">{m.text}</p>}
                  <div className="ab-after" style={{ '--after': after }}>
                    {m.show?.map((b, i) => (
                      <Block key={i} b={b} onOpen={b.type === 'image' && m.open ? () => onOpenCase(m.open) : undefined} />
                    ))}
                    {(m.open || m.go || m.links || m.nav) && (
                      <div className="ab-actions">
                        {m.nav && (
                          <button className="primary" onClick={() => go(m.nav)}>
                            <Ico d={I.down} size={14} /> {SECTION_NAME[m.nav]}
                          </button>
                        )}
                        {m.open && (
                          <button className="primary" onClick={() => onOpenCase(m.open)}>
                            Open the case <Ico d={I.arrow} size={14} />
                          </button>
                        )}
                        {m.go?.map(([label, id]) => (
                          <button key={id} onClick={() => go(id)}>
                            <Ico d={I.down} size={14} /> {label}
                          </button>
                        ))}
                        {m.links?.map(([label, href]) => (
                          <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                            {label} <Ico d={I.arrow} size={13} />
                          </a>
                        ))}
                      </div>
                    )}
                    {m.next?.length > 0 && (
                      <div className="ab-next">
                        {m.next.map((id) => (
                          <button key={id} onClick={() => ask(LABEL[id], id)} disabled={busy}>
                            {LABEL[id]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {busy && (
            <div className="ab-msg bot">
              <span className="ab-av" aria-hidden="true">
                <img src={avatar} alt="" />
              </span>
              <div className="ab-typing" aria-label="Typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>

        <div className="ask-quick" data-lenis-prevent>
          {starters.map((id) => (
            <button key={id} onClick={() => ask(LABEL[id], id)} disabled={busy}>
              {LABEL[id]}
            </button>
          ))}
        </div>

        <form
          className="ask-form"
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask about projects, skills, availability…"
            maxLength={200}
            aria-label="Your question"
          />
          <button type="submit" disabled={!text.trim() || busy} aria-label="Send">
            <Ico d={I.send} size={17} />
          </button>
        </form>
      </section>
    </>
  );
}
