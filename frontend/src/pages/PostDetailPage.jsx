import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deletePost, fetchPostById } from '../api/posts';
import { fetchCommentsByPost } from '../api/comments';
import { useAuth } from '../context/AuthContext';
import CommentSection from '../components/CommentSection';
import ConfirmModal from '../components/ConfirmModal';
import { formatDateTime, getInitials } from '../utils/formatDate';

export default function PostDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadArticle() {
      setLoading(true);
      setError('');
      try {
        const [postData, commentsData] = await Promise.all([
          fetchPostById(id),
          fetchCommentsByPost(id),
        ]);
        if (active) {
          setPost(postData.post);
          setComments(commentsData.comments || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Could not load this blog post.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadArticle();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleDeletePost() {
    setDeleting(true);
    try {
      await deletePost(id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to delete post.');
      setConfirmOpen(false);
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="container article-layout">
        <div className="state-box">
          <p>Loading article...</p>
        </div>
      </div>
    );
  }

  if (error && !post) {
    return (
      <div className="container article-layout">
        <Link to="/" className="back-link">
          ← Back to all posts
        </Link>
        <div className="state-box">
          <h2>Article unavailable</h2>
          <p>{error}</p>
          <Link to="/" className="btn btn-primary">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const authorName = post.author?.name || 'Unknown Author';
  const authorId = post.author?._id || post.author;
  const isAuthor = Boolean(user && authorId && user._id === authorId);

  return (
    <div className="container article-layout">
      <Link to="/" className="back-link">
        ← Back to all posts
      </Link>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <article className="article-card">
        <header className="article-header">
          <h1 className="article-title">{post.title}</h1>
          <div className="article-meta-row">
            <div className="author-block">
              <span className="avatar-circle" aria-hidden="true">
                {getInitials(authorName)}
              </span>
              <div>
                <div className="author-name">{authorName}</div>
                <div className="article-date">
                  Published <time dateTime={post.createdAt}>{formatDateTime(post.createdAt)}</time>
                </div>
              </div>
            </div>

            {isAuthor && (
              <div className="article-actions">
                <Link to={`/edit/${post._id}`} className="btn btn-secondary btn-sm">
                  Edit Post
                </Link>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setConfirmOpen(true)}
                >
                  Delete Post
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="article-body">{post.content}</div>
      </article>

      <CommentSection postId={post._id} comments={comments} onCommentsChange={setComments} />

      <ConfirmModal
        open={confirmOpen}
        title="Delete blog post"
        message="This will permanently delete your post and all comments on it. This action cannot be undone."
        confirmLabel="Delete post"
        busy={deleting}
        onConfirm={handleDeletePost}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
