import Seo from '../components/common/Seo';
import FaqList from '../components/common/FaqList';
import Footer from '../components/layout/Footer';
import { COURSES, COURSES_SEO, COURSES_FAQS, COURSES_UPDATED } from '../data/coursesData';

const ROWS = Object.keys(COURSES[0].rows);

export default function Courses() {
  return (
    <>
      <Seo title={COURSES_SEO.title} description={COURSES_SEO.description} keywords={COURSES_SEO.keywords} path="/courses" />

      <section className="hero hero-centered" style={{ padding: '64px clamp(22px, 6vw, 40px) 56px' }}>
        <div className="hero-ring r1" /><div className="hero-ring r2" /><div className="hero-ring rl1" />
        <div className="hero-inner">
          <h1 className="hero-h1">Menler courses</h1>
          <p className="hero-sub" style={{ maxWidth: 620 }}>{COURSES_SEO.intro}</p>
        </div>
      </section>

      <section className="section" style={{ background: 'var(--parchment)', paddingBottom: 48 }}>
        <div className="co-wrap">
          <h2 className="section-h2">Compare the three courses</h2>
          <div className="co-scroll" tabIndex={0} role="region" aria-label="Course comparison table">
            <table className="co-table">
              <thead>
                <tr><td />{COURSES.map((c) => <th key={c.path} scope="col"><a href={c.path}>{c.name}</a></th>)}</tr>
              </thead>
              <tbody>
                <tr><th scope="row">Choose it if</th>{COURSES.map((c) => <td key={c.path}>{c.pick}</td>)}</tr>
                {ROWS.map((k) => (
                  <tr key={k}><th scope="row">{k}</th>{COURSES.map((c) => <td key={c.path}>{c.rows[k]}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="co-text">Batch dates are on each course page. Not sure where you stand? Take the <a href="/aptitude">free AI Aptitude Test</a>.</p>
          <p className="co-text">Last updated {COURSES_UPDATED.label}.</p>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 56 }}>
        <div className="co-wrap">
          <h2 className="section-h2">Questions about our courses</h2>
          <FaqList items={COURSES_FAQS} headings />
        </div>
      </section>
      <Footer />
    </>
  );
}
