import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchPostById, updatePost } from '../api/posts';
import { useAuth } from '../context/AuthContext';
import PostForm from '../components/PostForm';

export default function EditPostPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadPost() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchPostById(id);
        const loaded = data.post;
        const authorId = loaded.author?._id || loaded.author;

        if (active) {
          if (user && authorId && user._id !== authorId) {
            setError('You can only edit blog posts that you authored.');
          } else {
            setPost(loaded);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load post for editing.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPost();
    return () => {
      active = false;
    };
  }, [id, user]);

  async function handleUpdate(payload) {
    await updatePost(id, payload);
    navigate(`/posts/${id}`);
  }

  if (loading) {
    return (
      <div className="container">
        <div className="state-box">
          <p>Loading post editor...</p>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container">
        <div className="state-box">
          <h2>Cannot edit post</h2>
          <p>{error || 'Post not found.'}</p>
          <Link to="/" className="btn btn-primary">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <PostForm
        heading="Edit post"
        subtitle="Refine your headline or update the article content."
        initialTitle={post.title}
        initialContent={post.content}
        submitLabel="Save Changes"
        submittingLabel="Saving..."
        onSubmit={handleUpdate}
        onCancel={() => navigate(`/posts/${id}`)}
      />
    </div>
  );
}
