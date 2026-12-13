import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import MotionReveal from '../../motion/MotionReveal.jsx';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import { formatBlogDate, getBlogPost } from './blogData.js';
import { fetchBlogPost, blogImageUrl } from './blogApi.js';
import './Blog.css';

const IMAGE_BLOCK = /^!\[(.*?)\]\((.+?)\)$/;

function renderBody(body) {
  return body.map((block, i) => {
    const img = block.match(IMAGE_BLOCK);
    if (img) {
      return (
        <img
          key={i}
          src={blogImageUrl(img[2])}
          alt={img[1]}
          loading="lazy"
          style={{ maxWidth: '100%', height: 'auto', borderRadius: 14, margin: '20px 0', display: 'block' }}
        />
      );
    }
    return <p key={i} style={{ whiteSpace: 'pre-line' }}>{block}</p>;
  });
}

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchBlogPost(slug)
      .then((p) => { if (alive) setPost(p); })
      .catch(() => {
        // Not in the database - fall back to the built-in sample posts
        if (alive) setPost(getBlogPost(slug) || null);
      })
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
      <div className="container mmc-blog-article-inner">
        <MotionReveal>
          <Link to="/blog" className="mmc-blog-back">
            <OutlineIcon name="arrow" size={16} />
            All posts
          </Link>
          <span className="mmc-blog-cat">{post.category}</span>
          <h1>{post.title}</h1>
          <p className="mmc-blog-article-meta">
            {post.author} · {formatBlogDate(post.date)}
          </p>
        </MotionReveal>

        {post.image && (
          <MotionReveal delay={80} className="mmc-blog-article-media">
            <img src={post.image} alt="" />
          </MotionReveal>
        )}

        <MotionReveal delay={120} className="mmc-blog-article-body">
          {renderBody(post.body || [])}
        </MotionReveal>
      </div>
    </article>
  );
}