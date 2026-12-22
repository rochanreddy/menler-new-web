import { useEffect, useRef } from 'react';
import './card-deal.css';

// Ported from the card-deal (shadcn/Tailwind/TS) component to plain JSX + CSS, since this site has no Tailwind.
// Each card is { label, content }. Colour card faces with var(--deal-bg), var(--deal-ink) and var(--deal-mute)
// so the copy that fills with the light picks up the tint colours.

const SEG = 24; // strips per card, so the curl reads as one smooth bend
const HALF = SEG / 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);

const FILL_MASK =
  'radial-gradient(circle at 100% 0%, #000 calc(var(--fill) * 150% - 40%), transparent calc(var(--fill) * 150%))';

function Face({ card }) {
  return (
    <>
      <div className="cd-fill">{card.content}</div>
      <div
        className="cd-fill"
        style={{
          '--deal-bg': 'var(--tint)',
          '--deal-ink': 'var(--tint-ink)',
          '--deal-mute': 'color-mix(in srgb, var(--tint-ink) 72%, transparent)',
          maskImage: FILL_MASK,
          WebkitMaskImage: FILL_MASK,
        }}
      >
        {card.content}
      </div>
      <span className="cd-fill cd-none" style={{ background: 'var(--shade)', opacity: 'var(--sh)' }} />
      <span
        className="cd-fill cd-none"
        style={{ background: 'linear-gradient(270deg, var(--shade), transparent 45%)', opacity: 'var(--edge-r)' }}
      />
      <span
        className="cd-fill cd-none"
        style={{ background: 'linear-gradient(90deg, var(--shade), transparent 45%)', opacity: 'var(--edge-l)' }}
      />
    </>
  );
}

function Strip({ card, side, k }) {
  const a = side > 0 ? 0.5 + k / SEG : 0.5 - (k + 1) / SEG;
  const b = 1 - a - 1 / SEG;
  // Each strip overlaps its neighbours by a pixel, so no hairline shows between them.
  const pct = (v) => `calc(${(v * 100).toFixed(3)}% - 1px)`;
  const turn =
    side > 0
      ? `rotateY(calc(var(--r) * ${k === 0 ? 0.5 : 1}deg))`
      : `rotateY(calc(var(--l) * ${k === 0 ? -0.5 : -1}deg))`;
  return (
    <div
      className="cd-strip cd-3d"
      style={{
        width: k === 0 ? `${100 / SEG}%` : '100%',
        ...(side > 0
          ? { left: k === 0 ? '50%' : '100%', transformOrigin: '0 50%' }
          : { right: k === 0 ? '50%' : '100%', transformOrigin: '100% 50%' }),
        transform: turn,
      }}
    >
      <div
        className="cd-strip-face"
        style={{
          left: `${(-a * SEG * 100).toFixed(3)}%`,
          width: `${SEG * 100}%`,
          clipPath: `inset(0 ${pct(b)} 0 ${pct(a)})`,
        }}
      >
        <Face card={card} />
      </div>
      {k + 1 < HALF && (
        <div className="cd-fill cd-3d">
          <Strip card={card} side={side} k={k + 1} />
        </div>
      )}
    </div>
  );
}

/**
 * Cards dealt into a grid as you scroll: each rises from a lower corner, curled like paper and filled with the
 * light, then flattens into its cell while the light drains out. The light behind the grid follows the pointer.
 * Layers passed as children sit under the cards and can read --p (scroll progress), --form (share landed) and
 * --pan (how far a phone's stack has scrolled up).
 */
export default function CardDeal({
  cards,
  columns = 2,
  aspect = 0.6,
  radius = 24,
  length = 3.6,
  tint = '#0a45ff',
  tintInk = '#ffffff',
  shade = '#040a26',
  curl = 100,
  headroom = 0.16,
  footroom = 0.12,
  glow = true,
  phoneColumns = 1,
  phoneAspect,
  children,
  className = '',
}) {
  const section = useRef(null);
  const panel = useRef(null);
  const settings = useRef({ columns, aspect, length, curl, headroom, footroom, phoneColumns, phoneAspect });
  useEffect(() => {
    settings.current = { columns, aspect, length, curl, headroom, footroom, phoneColumns, phoneAspect };
  });

  useEffect(() => {
    const sec = section.current;
    const pane = panel.current;
    const els = [...pane.querySelectorAll('[data-card]')];
    const light = pane.querySelector('[data-light]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const n = els.length;
    let raf = 0;
    let then = performance.now();
    let P = -1;
    let W = 0;
    let H = 0;
    let size = { w: 0, h: 0 };
    let grid = [];
    let overflow = 0;
    let side = [];
    let box = { x: 0, y: 0, w: 0, h: 0 };
    const glow = { x: 0, y: 0, tx: 0, ty: 0 };

    const layout = () => {
      W = pane.clientWidth;
      H = pane.clientHeight;
      const { columns: cfgCols, aspect: deskAspect, length: cfgLen, headroom: hr, footroom: fr, phoneColumns: pCols, phoneAspect: pAspect } = settings.current;
      // Phones get phoneColumns columns; if that's taller than the screen the stack scrolls up as cards land.
      const phone = W < 640;
      const cols = phone ? Math.min(pCols, n) : Math.min(cfgCols, n);
      const cfgAspect = phone && pAspect ? pAspect : deskAspect;
      const rows = Math.ceil(n / cols);
      const gap = phone ? (cols > 1 ? 10 : 14) : Math.min(22, Math.max(12, W * 0.014));
      const availW = Math.min(W * (phone && cols > 1 ? 0.92 : 0.9), 1100);
      const availH = H * (1 - hr - fr);
      const w = phone
        ? (cols > 1 ? (availW - gap * (cols - 1)) / cols : Math.min(availW, 520))
        : Math.min((availW - gap * (cols - 1)) / cols, (availH - gap * (rows - 1)) / rows / cfgAspect);
      size = { w, h: w * cfgAspect };
      const totalW = cols * w + (cols - 1) * gap;
      const totalH = rows * size.h + (rows - 1) * gap;
      overflow = Math.max(0, totalH - availH);
      const top = H * hr + Math.max(0, (availH - totalH) / 2) - H / 2;
      side = els.map((_, i) => (cols === 1 ? (i % 2 ? 1 : -1) : i % cols < cols / 2 ? -1 : 1));
      grid = els.map((_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        return { x: -totalW / 2 + c * (w + gap) + w / 2, y: top + r * (size.h + gap) + size.h / 2 };
      });
      box = { x: -totalW / 2, y: top, w: totalW, h: totalH };
      els.forEach((el) => {
        el.style.width = `${w}px`;
        el.style.height = `${size.h}px`;
        el.style.margin = `${-size.h / 2}px 0 0 ${-w / 2}px`;
      });
      pane.style.perspective = `${Math.max(900, W * 1.1)}px`;
      sec.style.height = `calc(${cfgLen} * 100svh + ${Math.round(overflow * 1.6)}px)`;
    };

    let running = false;
    let visible = true;

    const frame = (now) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const { curl: cfgCurl } = settings.current;

      const rect = sec.getBoundingClientRect();
      const target = reduced ? 1 : clamp(-rect.top / Math.max(1, rect.height - H));
      P = P < 0 ? target : P + (target - P) * (1 - Math.exp(-dt * 7));
      pane.style.setProperty('--p', P.toFixed(4));

      // Each card starts STEP after the last and takes FLIGHT to land, so two are usually in the air.
      const START = 0.04;
      const FLIGHT = n > 1 ? (0.8 - START) / (1 + (n - 1) * 0.32) : 0.76;
      const STEP = FLIGHT * 0.32;
      const pt = clamp((P - (START + FLIGHT * 0.8)) / (0.95 - (START + FLIGHT * 0.8)));
      const pan = overflow * smooth(pt);
      pane.style.setProperty('--pan', pan.toFixed(1));

      let landed = 0;
      els.forEach((el, i) => {
        const g = { x: grid[i].x, y: grid[i].y - pan };
        const s = side[i];
        const run = reduced ? 9 : (P - START - i * STEP) / FLIGHT;
        const t = clamp(run);
        const e = 1 - (1 - t) ** 1.45;
        const u = 1 - e;
        const from = { x: g.x + s * W * 0.2, y: H / 2 + size.h * 0.75 + H * 0.08 };
        const via = { x: g.x + s * W * 0.03, y: g.y + H * 0.3 };
        const x = u * u * from.x + 2 * u * e * via.x + e * e * g.x;
        const y = u * u * from.y + 2 * u * e * via.y + e * e * g.y;
        const z = Math.sin(Math.PI * t) * 140;
        const v = (1 - t) ** 1.5;
        const rx = 28 * v;
        const ry = -s * 62 * v ** 1.3;
        const rz = -s * 58 * v ** 1.2;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
        el.style.visibility = t <= 0 ? 'hidden' : 'visible';

        const bend = reduced ? 0 : cfgCurl * (1 - t) ** 1.2;
        const inner = bend / HALF;
        const outer = (bend * 0.08) / HALF;
        const flat = bend < 0.25;
        el.children[0].style.visibility = flat ? 'hidden' : '';
        el.children[1].style.visibility = flat ? '' : 'hidden';
        el.style.setProperty('--r', (s < 0 ? inner : outer).toFixed(3));
        el.style.setProperty('--l', (s < 0 ? outer : inner).toFixed(3));
        const face = Math.cos((ry * Math.PI) / 180) * Math.cos((rx * Math.PI) / 180);
        el.style.setProperty('--sh', (0.35 * (1 - face * face)).toFixed(3));
        const edge = Math.min(0.32, bend / 320).toFixed(3);
        el.style.setProperty('--edge-r', s < 0 ? edge : '0');
        el.style.setProperty('--edge-l', s < 0 ? '0' : edge);
        el.style.setProperty(
          '--fill',
          (reduced ? 0 : smooth(clamp(t / 0.55)) * (1 - smooth(clamp((run - 0.95) / 0.4)))).toFixed(3),
        );
        landed += smooth(clamp((t - 0.6) / 0.4)) / n;
      });
      pane.style.setProperty('--form', landed.toFixed(3));

      const k = 1 - Math.exp(-dt * 6);
      glow.x += (glow.tx - glow.x) * k;
      glow.y += (glow.ty - glow.y) * k;
      light.style.setProperty('--gx', `${(W / 2 + glow.x).toFixed(1)}px`);
      light.style.setProperty('--gy', `${(H / 2 + glow.y).toFixed(1)}px`);

      // Rest once scroll and light have caught up, or when off screen; scroll, pointer or resize wakes it.
      const moving = Math.abs(target - P) > 1e-4 || Math.abs(glow.tx - glow.x) + Math.abs(glow.ty - glow.y) > 0.5;
      if (visible && moving) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const wake = () => {
      if (running || !visible) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        wake();
      },
      { rootMargin: '100px' },
    );
    io.observe(sec);
    window.addEventListener('scroll', wake, { passive: true });

    layout();
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(pane);
    wake();

    const onMove = (e) => {
      const b = pane.getBoundingClientRect();
      glow.tx = e.clientX - b.left - b.width / 2;
      glow.ty = e.clientY - b.top - b.height / 2;
      wake();
    };
    const onLeave = () => {
      glow.tx = 0;
      glow.ty = box.y + box.h / 2;
      wake();
    };
    onLeave();
    pane.addEventListener('pointermove', onMove);
    pane.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('scroll', wake);
      ro.disconnect();
      pane.removeEventListener('pointermove', onMove);
      pane.removeEventListener('pointerleave', onLeave);
    };
  }, [cards.length]);

  return (
    <section ref={section} className={`cd-section ${className}`} style={{ height: `calc(${length} * 100svh)` }}>
      <div
        ref={panel}
        className="cd-pane"
        style={{
          '--tint': tint,
          '--tint-ink': tintInk,
          '--shade': shade,
          '--radius': `${radius}px`,
          '--p': 0,
          '--form': 0,
          '--pan': 0,
        }}
      >
        {children}
        <div data-light aria-hidden="true" className="cd-fill cd-none cd-light" style={glow ? undefined : { display: 'none' }} />
        <div className="cd-origin cd-3d cd-none" aria-hidden="true">
          {cards.map((card, i) => (
            <div key={i} data-card className="cd-card cd-3d" style={{ visibility: 'hidden' }}>
              {/* Bent, the card is a chain of strips; flat, it's one face, so no seam shows along its edges. */}
              <div className="cd-fill cd-3d">
                <Strip card={card} side={1} k={0} />
                <Strip card={card} side={-1} k={0} />
              </div>
              <div className="cd-fill cd-flat" style={{ visibility: 'hidden' }}>
                <Face card={card} />
              </div>
            </div>
          ))}
        </div>
        <ul className="cd-sr-only">
          {cards.map((c, i) => (
            <li key={i}>{c.label}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
