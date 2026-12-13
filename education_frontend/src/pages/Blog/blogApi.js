import api from '../../api/api.js';

// Change this to any image that exists in /public/images
const DEFAULT_COVER = '/images/banner-1.jpg';

const API_ORIGIN = String(api.defaults?.baseURL || '').replace(/\/api\/?$/, '');

export const blogImageUrl = (p) => {
  if (!p) return '';
  return /^https?:\/\//i.test(p) ? p : API_ORIGIN + p;
};

// Converts a post from the API into the shape the existing blog components expect
export function normalizePost(p) {
  return {
    id: p._id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || '',
    category: p.category || 'General',
    author: p.author || 'MapMyCareer360 Team',
    date: p.publishedAt || p.createdAt,
    image: blogImageUrl(p.coverImage) || DEFAULT_COVER,
    // blank line = new paragraph; a block like ![alt](/uploads/x.jpg) = inline image
    body: String(p.content || '').split(/\n{2,}/).map((s) => s.trim()).filter(Boolean),
  };
}

export async function fetchBlogPosts() {
  const res = await api.get('/blogs', { params: { limit: 100 } });
  return (res.data.posts || []).map(normalizePost);
}

export async function fetchBlogPost(slug) {
  const res = await api.get(`/blogs/${encodeURIComponent(slug)}`);
  return normalizePost(res.data.post);
}