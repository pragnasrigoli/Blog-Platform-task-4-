import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchPosts } from '../api/posts';
import PostCard from '../components/PostCard';

export default function HomePage() {
  const [posts, setPosts] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadPosts() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchPosts(activeQuery);
        if (active) {
          setPosts(data.posts || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load blog posts.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPosts();
    return () => {
      active = false;
    };
  }, [activeQuery]);

  function handleSearchSubmit(event) {
    event.preventDefault();
    setActiveQuery(searchInput.trim());
  }

  function handleClearSearch() {
    setSearchInput('');
    setActiveQuery('');
  }

  return (
    <div className="container">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-eyebrow">Community Publication</span>
          <h1>Stories, tutorials, and thoughtful discussions.</h1>
          <p>
            Publish your ideas, read perspectives from fellow writers, and join the conversation in the comments.
          </p>
        </div>

        <form className="search-bar" onSubmit={handleSearchSubmit} role="search">
          <div className="search-input-wrap">
            <input
              type="search"
              className="search-input"
              placeholder="Search articles..."
              aria-label="Search blog posts"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary btn-sm">
            Search
          </button>
          {activeQuery && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleClearSearch}>
              Clear
            </button>
          )}
        </form>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="state-box">
          <p>Loading published posts...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="state-box">
          <h2>{activeQuery ? 'No matching posts found' : 'No blog posts yet'}</h2>
          <p>
            {activeQuery
              ? `No articles matched "${activeQuery}". Try a different keyword.`
              : 'Be the first author to publish an article on Inkwell.'}
          </p>
          {activeQuery ? (
            <button type="button" className="btn btn-secondary" onClick={handleClearSearch}>
              Show all posts
            </button>
          ) : (
            <Link to="/create" className="btn btn-primary">
              Write a Post
            </Link>
          )}
        </div>
      ) : (
        <section className="posts-grid" aria-label="Published blog posts">
          {posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </section>
      )}
    </div>
  );
}
