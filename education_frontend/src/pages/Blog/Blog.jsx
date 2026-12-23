import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/api.js';
import ScrollCard from '../../motion/ScrollCard.jsx';
import MotionReveal, { staggerDelay } from '../../motion/MotionReveal.jsx';
import AnimatedText from '../../motion/AnimatedText.jsx';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import './Blog.css';

/* ============================== DATA / HELPERS ============================== */

// Change this to any image that exists in /public/images
const DEFAULT_COVER = '/images/banner-1.jpg';

const API_ORIGIN = String(api.defaults?.baseURL || '').replace(/\/api\/?$/, '');

const blogImageUrl = (p) => {
  if (!p) return '';
  return /^(https?:|data:)/i.test(p) ? p : API_ORIGIN + p;
};

// Built-in sample posts, shown only until the admin adds the first real post
const SAMPLE_POSTS = [
  {
    slug: 'how-to-read-kcet-cutoffs',
    title: 'How to read KCET cutoffs before you apply',
    excerpt: 'Safe, moderate and dream colleges — what those bands mean for a realistic option list.',
    category: 'KCET',
    author: 'Rajeev M P',
    date: '2026-07-14',
    image: '/images/hero-2-desktop.webp',
    body: [
      'KCET cutoffs are a map, not a promise. Last year’s closing rank for a course tells you where students actually landed, not where you are guaranteed a seat this year.',
      'Start by grouping options into safe, moderate and dream bands using your rank, category and preferred cities. A safe college should still be one you would attend. Dream options belong on the list only if you can absorb the wait.',
      'Refresh the list after every mock allotment. Fees, commute and course fit matter as much as the rank number on the sheet.',
    ],
  },
  {
    slug: 'when-career-assessment-helps',
    title: 'When a career assessment is worth doing',
    excerpt: 'Use aptitude and interest results as a filter, not as a final college name.',
    category: 'Assessment',
    author: 'Rakshith Kumar',
    date: '2026-06-28',
    image: '/images/hero-1-desktop.webp',
    body: [
      'An assessment is useful when you have too many course names and no way to rank them. It is less useful when you already know the field and only need cutoff data.',
      'Read aptitude and interest together. A high score in one stream with low interest often leads to a first-year drop. Treat the report as a shortlist of 3–5 directions, then check KCET or PGCET seats in those directions.',
      'Bring the report to counselling. The value is the conversation after the scores, not the PDF itself.',
    ],
  },
  {
    slug: 'pgcet-then-campus-visits',
    title: 'PGCET vs campus visits: a simple sequence',
    excerpt: 'Rank, category and course first — then compare fees and commute before you lock a choice.',
    category: 'PGCET',
    author: 'Raghavendra M',
    date: '2026-06-11',
    image: '/images/hero-3-desktop.webp',
    body: [
      'For postgraduate counselling, rank and category decide the feasible set. Visiting campuses before that set exists wastes travel and creates false favourites.',
      'Run a predictor, freeze 8–12 realistic programmes, then visit or call only those. Ask about lab load, internship support and fee timelines — not just the brochure ranking.',
      'If two programmes look equal on paper, commute and stipend patterns usually break the tie.',
    ],
  },
  {
    slug: 'building-a-college-compare-sheet',
    title: 'Build a college compare sheet that actually helps',
    excerpt: 'Fees, courses and rankings side by side — plus the columns families usually forget.',
    category: 'Admissions',
    author: 'Rajeev M P',
    date: '2026-05-22',
    image: '/images/student-to-professional.png',
    body: [
      'A compare sheet should answer one question: which campus can this student join and stay on without strain. Rankings alone do not answer that.',
      'Keep columns for total first-year fees, hostel, travel time, course availability in your category, and a simple yes/no for counselling support.',
      'Update the sheet after each counselling round. Retired options should leave the table so the remaining five stay visible.',
    ],
  },
  {
    slug: 'what-priority-support-changes',
    title: 'What counsellor support actually changes in counselling week',
    excerpt: 'Priority help is most useful when option-entry windows are short and family opinions conflict.',
    category: 'Guidance',
    author: 'Rakshith Kumar',
    date: '2026-05-03',
    image: '/images/hero-fallback-desktop.webp',
    body: [
      'Counselling week is noisy. Relatives, WhatsApp forwards and last year’s closing ranks all arrive at once. A counsellor’s job is to keep the option list consistent with rank and preference, not to add more colleges.',
      'Come with your assessment summary, a first draft of options, and the constraints you will not break — city, budget, or a must-have course.',
      'The session should end with a written order of choices you can paste into the portal, not a longer debate.',
    ],
  },
  {
    slug: 'kcet-mock-allotment-checklist',
    title: 'A KCET mock allotment checklist for parents',
    excerpt: 'What to verify after a mock round so the real option entry does not surprise you.',
    category: 'KCET',
    author: 'Raghavendra M',
    date: '2026-04-18',
    image: '/images/hero-2-mobile.webp',
    body: [
      'A mock allotment is a rehearsal. Treat a disappointing mock as information, not as a final result.',
      'Check whether the allotted course was high on your list or a leftover. If leftovers keep appearing, your safe band is too thin.',
      'Confirm documents, category claims and fee readiness before the real round. Rank strategy fails when paperwork is late.',
    ],
  },
].map((s) => ({ ...s, content: s.body.join('\n\n') }));

function getSamplePost(slug) {
  return SAMPLE_POSTS.find((p) => p.slug === slug) || null;
}

function getBlogCategories(posts) {
  return [...new Set(posts.map((p) => p.category))];
}

function filterBlogPosts(posts, { query = '', category = 'All' } = {}) {
  const needle = query.trim().toLowerCase();
  return posts.filter((post) => {
    if (category !== 'All' && post.category !== category) return false;
    if (!needle) return true;
    return [post.title, post.excerpt, post.category, post.author]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
}

// Works for "2026-07-14" AND full ISO strings like "2026-12-21T11:03:08.193Z"
function formatBlogDate(value) {
  if (!value) return '';
  const str = String(value);
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(str) ? `${str}T00:00:00` : str);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function normalizePost(p) {
  return {
    id: p._id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || '',
    category: p.category || 'General',
    author: p.author || 'MapMyCareer360 Team',
    date: p.publishedAt || p.createdAt,
    image: blogImageUrl(p.coverImage) || DEFAULT_COVER,
    content: String(p.content || ''),
  };
}

async function fetchBlogPosts() {
  const res = await api.get('/blogs', { params: { limit: 100 } });
  return (res.data.posts || []).map(normalizePost);
}

async function fetchBlogPost(slug) {
  const res = await api.get(`/blogs/${encodeURIComponent(slug)}`);
  return normalizePost(res.data.post);
}

/* ============================== CONTENT RENDERER ============================== */

const IMAGE_BLOCK = /^!\[(.*?)\]\((.+?)\)$/;
const LOOKS_LIKE_HTML = /<\/?(p|h[1-6]|ul|ol|li|div|br|img|a|strong|em|b|i|table|blockquote|span)\b[^>]*>/i;

// Strips anything dangerous from admin-pasted HTML
function sanitizeHtml(html) {
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,link,meta').forEach((n) => n.remove());
  doc.body.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'src') && val.startsWith('javascript:')) el.removeAttribute(attr.name);
    });
    if (el.tagName === 'IMG') {
      const src = el.getAttribute('src');
      if (src) el.setAttribute('src', blogImageUrl(src));
      el.setAttribute('loading', 'lazy');
    }
    if (el.tagName === 'A') {
      el.setAttribute('rel', 'noopener noreferrer');
      if (/^https?:/i.test(el.getAttribute('href') || '')) el.setAttribute('target', '_blank');
    }
  });
  return doc.body.innerHTML;
}

// **bold** and [text](url) inside a line of text
function renderInline(text, keyPrefix) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={key}>{bold[1]}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const external = /^https?:/i.test(link[2]);
      return (
        <a key={key} href={link[2]} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

function renderPlainContent(raw) {
  const text = raw
    .replace(/\r\n?/g, '\n') // Windows line endings from the admin form
    .replace(/(!\[[^\]]*\]\([^)]+\))/g, '\n\n$1\n\n'); // every image gets its own block

  const blocks = text.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);

  return blocks.map((block, i) => {
    const img = block.match(IMAGE_BLOCK);
    if (img) {
      return <img key={i} className="mmc-blog-inline-img" src={blogImageUrl(img[2])} alt={img[1]} loading="lazy" />;
    }

    const heading = block.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const Tag = heading[1].length <= 2 ? 'h2' : 'h3';
      return <Tag key={i}>{renderInline(heading[2], `h${i}`)}</Tag>;
    }

    const lines = block.split('\n');
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      return (
        <ul key={i}>
          {lines.map((l, j) => <li key={j}>{renderInline(l.replace(/^\s*[-*•]\s+/, ''), `u${i}-${j}`)}</li>)}
        </ul>
      );
    }
    if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
      return (
        <ol key={i}>
          {lines.map((l, j) => <li key={j}>{renderInline(l.replace(/^\s*\d+[.)]\s+/, ''), `o${i}-${j}`)}</li>)}
        </ol>
      );
    }

    return <p key={i} style={{ whiteSpace: 'pre-line' }}>{renderInline(block, `p${i}`)}</p>;
  });
}

function PostContent({ content }) {
  const raw = String(content || '').trim();
  if (!raw) return <p>This post has no content yet. Please check back soon.</p>;
  if (LOOKS_LIKE_HTML.test(raw)) {
    return <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(raw) }} />;
  }
  return <>{renderPlainContent(raw)}</>;
}

// Extra styling for headings / lists / links / images inside articles
const ARTICLE_CSS = `
.mmc-blog-article-body h2 { margin: 30px 0 12px; font-size: 1.5rem; line-height: 1.3; letter-spacing: -0.02em; color: var(--mmc-dark, #1e293b); }
.mmc-blog-article-body h3 { margin: 24px 0 10px; font-size: 1.2rem; line-height: 1.35; color: var(--mmc-dark, #1e293b); }
.mmc-blog-article-body ul, .mmc-blog-article-body ol { margin: 0 0 18px; padding-left: 22px; color: var(--mmc-muted); font-size: 1.02rem; line-height: 1.75; }
.mmc-blog-article-body li { margin-bottom: 6px; }
.mmc-blog-article-body a { color: var(--mmc-blue); text-decoration: underline; }
.mmc-blog-article-body strong { color: var(--mmc-dark, #1e293b); }
.mmc-blog-article-body img { max-width: 100%; height: auto; border-radius: 8px; margin: 20px 0; display: block; }
.mmc-blog-article-body table { width: 100%; border-collapse: collapse; margin: 0 0 18px; display: block; overflow-x: auto; }
.mmc-blog-article-body th, .mmc-blog-article-body td { border: 1px solid var(--mmc-border); padding: 8px 10px; text-align: left; }
.mmc-blog-article-body blockquote { margin: 0 0 18px; padding: 4px 16px; border-left: 3px solid var(--mmc-orange); color: var(--mmc-muted); }
.mmc-blog-article-body { opacity: 1 !important; transform: none !important; visibility: visible !important; }
`;

/* ============================== LIST COMPONENTS ============================== */

function BlogHeader() {
  return (
    <MotionReveal as="header" className="mmc-blog-hero" strong>
      <p className="mmc-section-eyebrow mmc-heading-italic">
        <AnimatedText mark="Blog">Blog</AnimatedText>
      </p>
      <h1 className="mmc-heading-italic">
        <AnimatedText mark="students">Guidance notes for students and parents</AnimatedText>
      </h1>
      <p>Short reads on assessments, predictors, and admissions from the MapMyCareer360 team.</p>
    </MotionReveal>
  );
}

function BlogSearch({ value, onChange }) {
  return (
    <label className="mmc-blog-search">
      <span className="sr-only">Search posts</span>
      <span className="mmc-blog-search-icon">
        <OutlineIcon name="search" size={18} />
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search posts"
        autoComplete="off"
      />
      {value ? (
        <button type="button" className="mmc-blog-search-clear" onClick={() => onChange('')} aria-label="Clear search">
          <OutlineIcon name="close" size={16} />
        </button>
      ) : null}
    </label>
  );
}

function BlogFilter({ categories, value, onChange }) {
  const options = ['All', ...categories];
  return (
    <div className="mmc-blog-filter">
      <label className="mmc-blog-filter-select">
        <span className="sr-only">Filter by category</span>
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((c) => (
            <option key={c} value={c}>{c === 'All' ? 'All Posts' : c}</option>
          ))}
        </select>
      </label>

      <div className="mmc-blog-filter-pills" role="tablist" aria-label="Filter by category">
        {options.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={value === c}
            className={`mmc-blog-pill${value === c ? ' is-active' : ''}`}
            onClick={() => onChange(c)}
          >
            {c === 'All' ? 'All Posts' : c}
          </button>
        ))}
      </div>
    </div>
  );
}

function BlogCard({ post, index = 0 }) {
  return (
    <ScrollCard
      as={Link}
      to={`/blog/${post.slug}`}
      className="mmc-blog-card"
      index={index}
      delay={staggerDelay(index, 90)}
      aria-label={`${post.title}. ${post.excerpt}`}
    >
      <span className="mmc-blog-card-spin" aria-hidden="true" />
      <article className="mmc-blog-card-inner">
        <div className="mmc-blog-card-media">
          <img src={post.image} alt="" loading="lazy" />
        </div>
        <div className="mmc-blog-card-body">
          <span className="mmc-blog-cat">{post.category}</span>
          <h2>{post.title}</h2>
          <p>{post.excerpt}</p>
          <div className="mmc-blog-card-meta">
            <span>{post.author}</span>
            <span>{formatBlogDate(post.date)}</span>
          </div>
          <span className="mmc-blog-more">
            Read more <OutlineIcon name="arrow" size={14} />
          </span>
        </div>
      </article>
    </ScrollCard>
  );
}

function BlogGrid({ posts }) {
  return (
    <div className="mmc-blog-grid mmc-scroll-stage">
      {posts.map((post, index) => (
        <BlogCard key={post.slug} post={post} index={index} />
      ))}
    </div>
  );
}

function BlogEmptyState({ onClear }) {
  return (
    <div className="mmc-blog-empty">
      <span className="mmc-blog-empty-icon">
        <OutlineIcon name="book" size={28} />
      </span>
      <h2>No posts found</h2>
      <p>Try a different keyword or choose another category.</p>
      <button type="button" className="btn btn-ink" onClick={onClear}>
        Clear search and filters
      </button>
    </div>
  );
}

/* ============================== BLOG LIST PAGE ============================== */

export default function Blog() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [allPosts, setAllPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchBlogPosts()
      .then((list) => { if (alive) setAllPosts(list.length ? list : SAMPLE_POSTS); })
      .catch(() => { if (alive) setAllPosts(SAMPLE_POSTS); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const categories = useMemo(() => getBlogCategories(allPosts), [allPosts]);
  const posts = useMemo(
    () => filterBlogPosts(allPosts, { query, category }),
    [allPosts, query, category]
  );

  const clearAll = () => {
    setQuery('');
    setCategory('All');
  };

  return (
    <div className="mmc-blog-page">
      <div className="container">
        <BlogHeader />

        <div className="mmc-blog-toolbar">
          <BlogSearch value={query} onChange={setQuery} />
          <BlogFilter categories={categories} value={category} onChange={setCategory} />
        </div>

        {loading ? (
          <p className="mmc-blog-count">Loading posts...</p>
        ) : (
          <>
            <p className="mmc-blog-count">
              {posts.length} {posts.length === 1 ? 'post' : 'posts'}
            </p>
            {posts.length ? <BlogGrid posts={posts} /> : <BlogEmptyState onClear={clearAll} />}
          </>
        )}
      </div>
    </div>
  );
}

/* ============================== SINGLE POST PAGE ============================== */

export function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchBlogPost(slug)
      .then((p) => { if (alive) setPost(p); })
      .catch(() => { if (alive) setPost(getSamplePost(slug)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="mmc-blog-page">
        <div className="container"><p className="mmc-blog-count">Loading...</p></div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mmc-blog-page">
        <div className="container">
          <div className="mmc-blog-empty">
            <span className="mmc-blog-empty-icon">
              <OutlineIcon name="book" size={28} />
            </span>
            <h2>Post not found</h2>
            <p>This note may have moved. Browse the latest guidance instead.</p>
            <Link to="/blog" className="btn btn-ink">Back to Blog</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="mmc-blog-page mmc-blog-article">
      <style>{ARTICLE_CSS}</style>
      <div className="container mmc-blog-article-inner">
        <MotionReveal>
          <Link to="/blog" className="mmc-blog-back">
            <OutlineIcon name="arrow" size={16} />
            All posts
          </Link>
          <div>
            <span className="mmc-blog-cat">{post.category}</span>
          </div>
          <h1>{post.title}</h1>
          <p className="mmc-blog-article-meta">
            {post.author}
            {formatBlogDate(post.date) ? ` · ${formatBlogDate(post.date)}` : ''}
          </p>
        </MotionReveal>

        {post.image && (
          <div className="mmc-blog-article-media">
            <img src={post.image} alt="" />
          </div>
        )}

        {/* Plain div (no scroll-reveal animation) so the content can never stay hidden */}
        <div className="mmc-blog-article-body">
          <PostContent content={post.content} />
        </div>
      </div>
    </article>
  );
}