import { useEffect, useRef, useState } from 'react';
import Figure from './Figure';
import { coverFor } from '../data/media';
import { scrollToId } from '../hooks';

// The page scrolls down; here it turns sideways. The section pins to the
// screen and the vertical scroll drives a row of project panels to the left.
// When the last panel is in view the page goes back to scrolling down.
//
// On touch screens, narrow windows and with reduced motion there is no pin:
// the row becomes a plain swipeable strip that snaps to each panel.

const Arrow = ({ size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="ico">
    <path d="M5 12h13M13 6l6 6-6 6" />
  </svg>
);

const clamp01 = (x) => Math.min(1, Math.max(0, x));

export default function HorizontalWork({ projects, onOpen }) {
  const section = useRef(null);
  const track = useRef(null);
  const bar = useRef(null);
  const geo = useRef({ dist: 0, top: 0 });
  const [pinned, setPinned] = useState(false);
  const [current, setCurrent] = useState(0);

  // pin only where a wheel or trackpad drives the page
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const on = () => setPinned(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    const sec = section.current;
    const row = track.current;
    if (!sec || !row) return undefined;
    const cards = [...row.querySelectorAll('.hcard')];

    if (!pinned) {
      sec.style.height = '';
      row.style.transform = '';
      cards.forEach((c) => {
        c.style.removeProperty('--px');
        c.style.removeProperty('--ax');
      });
      // the strip still reports which panel is in view
      const onScroll = () => {
        const max = row.scrollWidth - row.clientWidth;
        const p = max > 0 ? row.scrollLeft / max : 0;
        bar.current?.style.setProperty('--p', p.toFixed(4));
        setCurrent(Math.round(p * (projects.length - 1)));
      };
      row.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      return () => row.removeEventListener('scroll', onScroll);
    }

    const measure = () => {
      const dist = Math.max(0, row.scrollWidth - window.innerWidth);
      geo.current.dist = dist;
      sec.style.height = `${window.innerHeight + dist}px`;
      geo.current.top = sec.getBoundingClientRect().top + window.scrollY;
    };

    let raf = 0;
    let last = -1;
    let vel = 0;
    const ghost = sec.querySelector('.hwork-ghost');
    const paint = () => {
      raf = 0;
      const { dist } = geo.current;
      const p = dist ? clamp01(-sec.getBoundingClientRect().top / dist) : 0;
      const moved = last < 0 ? 0 : (p - last) * dist;
      // speed of the row, smoothed, so the skew eases in and settles back
      vel += (Math.max(-60, Math.min(60, moved)) - vel) * 0.18;
      const still = Math.abs(p - last) < 0.0002 && Math.abs(vel) < 0.05;
      if (still) {
        sec.style.setProperty('--v', '0');
        return;
      }
      last = p;
      const x = -p * dist;
      row.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      if (ghost) ghost.style.transform = `translate3d(${(x * 0.28).toFixed(1)}px,-50%,0)`;
      sec.style.setProperty('--v', vel.toFixed(3));
      bar.current?.style.setProperty('--p', p.toFixed(4));
      // where each panel sits from the centre of the screen (-0.5 left edge, 0.5 right edge):
      // its image drifts against the row, and the panels near the edges turn away and dim
      const vw = window.innerWidth;
      cards.forEach((c) => {
        const off = (c.offsetLeft + x + c.offsetWidth / 2 - vw / 2) / vw;
        if (off > -1.2 && off < 1.2) {
          c.style.setProperty('--px', off.toFixed(3));
          c.style.setProperty('--ax', Math.min(1, Math.max(0, Math.abs(off) - 0.14) * 2.4).toFixed(3));
        }
      });
      setCurrent(Math.min(projects.length - 1, Math.round(p * (projects.length - 1))));
      // keep painting until the skew has settled
      if (Math.abs(vel) > 0.05) raf = requestAnimationFrame(paint);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };

    measure();
    paint();
    const ro = new ResizeObserver(() => {
      measure();
      last = -1;
      on();
    });
    ro.observe(row);
    window.addEventListener('resize', on);
    window.addEventListener('scroll', on, { passive: true });
    document.fonts?.ready.then(() => {
      measure();
      last = -1;
      on();
    });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', on);
      window.removeEventListener('scroll', on);
      sec.style.height = '';
      row.style.transform = '';
    };
  }, [pinned, projects.length]);

  // keyboard: tabbing onto a panel scrolls the page to where that panel is in view
  const onFocus = (e) => {
    if (!pinned) return;
    const card = e.target.closest('.hcard');
    const row = track.current;
    if (!card || !row) return;
    const { dist } = geo.current;
    const target = clamp01((card.offsetLeft + card.offsetWidth / 2 - window.innerWidth / 2) / dist);
    const top = section.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + target * dist });
  };

  return (
    <section ref={section} id="work" className={`hwork ${pinned ? 'is-pinned' : 'is-strip'}`} data-swarm="field" data-side="C" data-dim="0.35">
      <div className="hwork-pin">
        <p className="hwork-ghost" aria-hidden="true">
          Selected work · Selected work
        </p>
        <header className="hwork-head">
          <p className="kicker">
            <span>03</span> Work
          </p>
          <div className="hwork-count" aria-hidden="true">
            <b>{String(current + 1).padStart(2, '0')}</b>
            <span>/ {String(projects.length).padStart(2, '0')}</span>
          </div>
        </header>

        <div className="hwork-row" ref={track} onFocus={onFocus}>
          <div className="hwork-intro">
            <h2 className="hwork-title">
              {projects.length} projects,
              <br />
              <em>numbers</em> included.
            </h2>
            <p>Each one with the number that told me it worked. Open any of them for the full story.</p>
            <p className="hwork-hint" aria-hidden="true">
              {pinned ? 'Keep scrolling' : 'Swipe'} <Arrow size={16} />
            </p>
          </div>

          {projects.map((p, i) => {
            const cover = coverFor(p.slug);
            return (
              <button key={p.slug} className="hcard" onClick={() => onOpen(p.slug)} aria-label={`${p.title}, ${p.metric}. Open the case`}>
                <span className="hcard-shot">
                  {cover ? <img src={cover} alt="" loading="lazy" /> : <Figure kind={p.figure} label="" />}
                  <span className="hcard-metric">{p.metric}</span>
                </span>
                <span className="hcard-meta">
                  <span className="hcard-n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="hcard-text">
                    <b>{p.title}</b>
                    <small>
                      {[p.field, p.year].filter(Boolean).join(' · ')}
                    </small>
                  </span>
                  <Arrow size={20} />
                </span>
                <span className="hcard-sum">{p.summary}</span>
              </button>
            );
          })}

          <div className="hwork-end">
            <p>Prefer a list?</p>
            <button className="btn btn-line" onClick={() => scrollToId('index')}>
              Full index <Arrow size={16} />
            </button>
          </div>
        </div>

        <div className="hwork-bar" aria-hidden="true">
          <i ref={bar} />
        </div>
      </div>
    </section>
  );
}
