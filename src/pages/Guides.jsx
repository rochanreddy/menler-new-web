import { Link, useParams } from 'react-router-dom';
import Seo from '../components/common/Seo';
import FaqList from '../components/common/FaqList';
import Footer from '../components/layout/Footer';
import NotFound from './NotFound';
import { GUIDES, GUIDES_SEO, guideBySlug, guideDate } from '../data/guides';

function Block({ b }) {
  if (b.type === 'list') return <ul className="gd-list">{b.items.map((t) => <li key={t}>{t}</li>)}</ul>;
  if (b.type === 'steps') {
    return <ol className="gd-steps">{b.items.map((s) => <li key={s.title}><strong>{s.title}</strong><span>{s.text}</span></li>)}</ol>;
  }
  if (b.type === 'table') {
    return (
      <div className="co-scroll" tabIndex={0} role="region" aria-label="Table">
        <table className="co-table gd-table">
          <thead><tr>{b.head.map((h, i) => (h ? <th key={i} scope="col">{h}</th> : <td key={i} />))}</tr></thead>
          <tbody>
            {b.rows.map((r) => (
              <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return <p className="gd-p">{b.text}</p>;
}

function GuideCards({ guides, as: Heading = 'h2' }) {
  return (
    <ul className="gd-cards">
      {guides.map((g) => (
        <li key={g.slug}>
          <Link to={`/guides/${g.slug}`}>
            <Heading>{g.title}</Heading>
            <p>{g.description}</p>
            <span>{g.readMins} min read</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function GuidesIndex() {
  return (
    <>
      <Seo title={GUIDES_SEO.title} description={GUIDES_SEO.description} keywords={GUIDES_SEO.keywords} path="/guides" />
      <section className="section gd-page">
        <div className="co-wrap">
          <h1 className="gd-h1">{GUIDES_SEO.h1}</h1>
          <p className="gd-meta">{GUIDES_SEO.intro}</p>
          <GuideCards guides={GUIDES} />
        </div>
      </section>
      <Footer />
    </>
  );
}

export default function Guide() {
  const { slug } = useParams();
  const g = guideBySlug(slug);
  if (!g) return <NotFound />;

  return (
    <>
      <Seo title={g.metaTitle} description={g.description} keywords={g.keywords} path={`/guides/${g.slug}`} type="article" />
      <section className="section gd-page">
        <article className="gd-article">
          <nav className="gd-crumbs" aria-label="Breadcrumb"><Link to="/guides">Guides</Link></nav>
          <h1 className="gd-h1">{g.title}</h1>
          <p className="gd-meta">By Menler. Updated {guideDate(g.updated)}. {g.readMins} min read.</p>
          <p className="gd-answer">{g.answer}</p>
          {g.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="gd-h2">{s.heading}</h2>
              {s.blocks.map((b, i) => <Block key={i} b={b} />)}
            </section>
          ))}
          <h2 className="gd-h2">Common questions</h2>
          <FaqList items={g.faq} headings />
          <aside className="gd-cta">
            <h2>{g.cta.title}</h2>
            <p>{g.cta.text}</p>
            <Link className="btn-primary" to={g.cta.href}>{g.cta.label}</Link>
          </aside>
          <h2 className="gd-h2">Read next</h2>
          <GuideCards guides={g.related.map(guideBySlug)} as="h3" />
        </article>
      </section>
      <Footer />
    </>
  );
}
