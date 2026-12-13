import React, { useEffect, useMemo, useState } from 'react';
import BlogHeader from './BlogHeader.jsx';
import BlogSearch from './BlogSearch.jsx';
import BlogFilter from './BlogFilter.jsx';
import BlogGrid from './BlogGrid.jsx';
import BlogEmptyState from './BlogEmptyState.jsx';
import { BLOG_POSTS, filterBlogPosts, getBlogCategories } from './blogData.js';
import { fetchBlogPosts } from './blogApi.js';
import './Blog.css';

export default function Blog() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [allPosts, setAllPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchBlogPosts()
      .then((list) => {
        // Until the admin adds the first post, keep showing the built-in sample posts
        if (alive) setAllPosts(list.length ? list : BLOG_POSTS);
      })
      .catch(() => { if (alive) setAllPosts(BLOG_POSTS); })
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

            {posts.length ? (
              <BlogGrid posts={posts} />
            ) : (
              <BlogEmptyState onClear={clearAll} />
            )}
          </>
        )}
      </div>
    </div>
  );
}