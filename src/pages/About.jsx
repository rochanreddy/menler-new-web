import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import CtaBanner from '../components/common/CtaBanner';
import Footer from '../components/layout/Footer';
import Seo from '../components/common/Seo';
import FaqList from '../components/common/FaqList';
import MentorsRail from '../components/common/MentorsRail';
import MenlerCommunitySection from '../components/common/MenlerCommunitySection';
import MenlerWordmark from '../components/common/MenlerWordmark';
import { useApply } from '../components/common/ApplyContext';
import { ABOUT_FAQS, ABOUT_VALUES as VALUES } from '../data/pageCopy';
import { GOOGLE_REVIEWS, REVIEW_SITES, REVIEWS_CHECKED } from '../data/reviews';

const SECTIONS = ['#working-with-us', '#reviews'];


export default function About() {
  const openApply = useApply();
  const location = useLocation();

  // Footer links land here with #working-with-us or #reviews;
  // scroll to that section once the page lands (after the global scroll-to-top).
  useEffect(() => {
    if (!SECTIONS.includes(location.hash)) return;
    const el = document.getElementById(location.hash.slice(1));
    if (!el) return;
    const t = setTimeout(() => {
      if (window.__lenis) window.__lenis.scrollTo(el, { offset: -70 });
      else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 140);
    return () => clearTimeout(t);
  }, [location.hash, location.key]);

  return (
    <>
      <Seo
        title="Menler Reviews — About Menler, AI Learning Company India"
        description="Menler reviews and the company behind them. Rated 5.0 on Google by learners and 4.9 on AmbitionBox by employees. Menler is an AI learning company in Bengaluru."
        keywords="Menler reviews, Menler review, Menler Learning Systems reviews, About Menler, About Menler AI, AI learning company India, Menler AI, AI-native workforce, AI fellowship India"
        path="/about"
      />
      {/* ── HERO ── */}
      <section className="about-hero hero hero-centered" style={{ padding: '64px clamp(22px, 6vw, 40px) 56px' }}>
        <div className="hero-ring r1" /><div className="hero-ring r2" /><div className="hero-ring rl1" />
        <div className="hero-inner">
          <p className="hero-eyebrow" style={{ color: 'var(--lavender)' }}>About Menler</p>
          <h1 className="hero-h1">AI learning, built for<br /><em>the people doing the work.</em></h1>
          <p className="hero-sub about-hero-sub" style={{ maxWidth: 570 }}>Menler helps students and professionals become AI Native through <br />hands-on learning, shipped projects, and a builder-first community.<br />The true measure of learning is what you can build on Monday morning.</p>
        </div>
      </section>
      
      {/* ── OUR STORY ── */}
      <section className="section" style={{ background: 'var(--parchment)' }}>
        <p className="section-label">Our story</p>
        <h2 className="section-h2">Why we built<br /><em>Menler.</em></h2>
        <div className="about-grid">
          <div className="about-card" style={{ background: 'var(--ink)', color: '#EEEDFE', padding: 28, borderRadius: 14, display: 'flex', flexDirection: 'column' }}>
            <p className="about-card-label" style={{ color: 'var(--lavender)' }}>Vision</p>
            <p style={{ fontFamily: "'DM Serif Display',serif", fontSize: 19.5, lineHeight: 1.4, color: '#EEEDFE', fontStyle: 'italic' }}>To build the AI-native professionals powering India's next decade of growth.</p>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 28 }}>
              <MenlerWordmark size={92} theme="dark" />
            </div>
          </div>
          <div className="about-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ background: 'var(--cloud)', borderRadius: 10, padding: '18px 20px' }}>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--specialist)', marginBottom: 4 }}>Pedagogy</p>
              <p style={{ fontSize: 14, color: 'var(--ink)', lineHeight: 1.6 }}>Menler starts with the realities of the modern workplace—not the classroom. Every program is built backwards from the skills, workflows, and outcomes required to create value with AI.</p>
            </div>
            <div style={{ background: '#E1F5EE', borderRadius: 10, padding: '18px 20px' }}>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--forest)', marginBottom: 4 }}>Opportunity</p>
              <p style={{ fontSize: 14, color: 'var(--ink)', lineHeight: 1.6 }}>Learning is measured by performance, not participation. Every Menler program is built backwards from the capabilities required to create value with AI in workplace.</p>
            </div>
            <div style={{ background: '#FAEEDA', borderRadius: 10, padding: '18px 20px' }}>
              <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#854F0B', marginBottom: 4 }}>Specialisation</p>
              <p style={{ fontSize: 14, color: 'var(--ink)', lineHeight: 1.6 }}>The measure of learning isn't course completion. It's workplace performance. Menler is built around that belief.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── VALUES ── */}
      <section className="section" style={{ background: 'white' }}>
        <p className="section-label">What we stand for</p>
        <h2 className="section-h2">Six values that<br /><em>run Menler.</em></h2>
        <div className="values-grid">
          {VALUES.map((v, i) => (
            <div key={i} className="value">
              <p className="value-title">{v.title}</p>
              <p className="value-desc">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── REVIEWS ── */}
      <section id="reviews" className="section" style={{ background: 'white', paddingTop: 0 }}>
        <p className="section-label">Menler reviews</p>
        <h2 className="section-h2">What people say<br /><em>about Menler.</em></h2>
        <div className="rv-sites">
          {REVIEW_SITES.map((s) => (
            <a key={s.name} className="rv-site" href={s.url} target="_blank" rel="noopener noreferrer">
              <span className="rv-score"><b>{s.score}</b><small>out of 5</small></span>
              <span className="rv-about">
                <strong>{s.name}</strong>
                <small>{s.who}</small>
                <span>{s.desc}</span>
                <em>{s.link}</em>
              </span>
            </a>
          ))}
        </div>
        <div className="rv-grid">
          {GOOGLE_REVIEWS.slice(0, 6).map((r) => (
            <figure key={r.name} className="rv-card">
              <blockquote>{r.text}</blockquote>
              <figcaption><b>{r.name}</b><small>{r.about ? `${r.about} · Google review` : 'Google review'}</small></figcaption>
            </figure>
          ))}
        </div>
        <p className="rv-note">Ratings as shown on each site in {REVIEWS_CHECKED}.</p>
      </section>

      {/* ── TEAM ── */}
      <section className="section" style={{ background: 'var(--parchment)' }}>
        <p className="section-label">The team</p>
        <h2 className="section-h2">Built by <em>practitioners.</em></h2>
        <div style={{ marginTop: 40 }}>
          <MentorsRail bare rows={1} />
        </div>
      </section>

      <MenlerCommunitySection className="menler-community--page" />

      {/* ── WHO MENLER IS ── */}
      <section className="section" style={{ background: 'white' }}>
        <p className="section-label">About the company</p>
        <h2 className="section-h2">What is <em>Menler?</em></h2>
        <FaqList items={ABOUT_FAQS} headings />
      </section>

      {/* ── WORKING WITH US ── */}
      <section id="working-with-us" className="section" style={{ background: 'white' }}>
        <p className="section-label">Working with us</p>
        <h2 className="section-h2">Three ways to<br /><em>work with Menler.</em></h2>
        <div className="qualify-grid">
          <div className="qualify-card">
            <p className="qualify-title">Hire from Menler</p>
            <p className="qualify-desc">Access AI-native talent trained to drive impact across business and technology functions.</p>
            <a className="qualify-cta" href="https://mail.google.com/mail/?view=cm&fs=1&to=team@menler.in&su=Working%20with%20Menler" target="_blank" rel="noopener noreferrer"><svg className="qualify-mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>team@menler.in</a>
          </div>
          <div className="qualify-card">
            <p className="qualify-title">Menler Teams <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}></span></p>
            <p className="qualify-desc">Equip operator-led AI enablement designed around your workflows, teams, and business goals.</p>
            <a className="qualify-cta" href="https://mail.google.com/mail/?view=cm&fs=1&to=team@menler.in&su=Working%20with%20Menler" target="_blank" rel="noopener noreferrer"><svg className="qualify-mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>team@menler.in</a>
          </div>
          <div className="qualify-card">
            <p className="qualify-title">Careers at Menler</p>
            <p className="qualify-desc">Join us in building India's AI-native workforce alongside builders, operators, and educators.</p>
            <a className="qualify-cta" href="https://mail.google.com/mail/?view=cm&fs=1&to=team@menler.in&su=Working%20with%20Menler" target="_blank" rel="noopener noreferrer"><svg className="qualify-mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>team@menler.in</a>
          </div>
        </div>
      </section>

      <CtaBanner
        badge="Applications open · Limited seats per program "
        title="This is your turning point."
        subtitle="AI learning, built for the people doing the work."
        buttonText="Apply Now"
        onButtonClick={openApply}
      />

      <Footer />
    </>
  );
}
