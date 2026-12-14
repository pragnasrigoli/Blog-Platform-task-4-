import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createComment, deleteComment } from '../api/comments';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, getInitials } from '../utils/formatDate';
import ConfirmModal from './ConfirmModal';

export default function CommentSection({ postId, comments, onCommentsChange }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function handleCreateComment(event) {
    event.preventDefault();
    setError('');

    const trimmed = content.trim();
    if (!trimmed) {
      setError('Please enter a comment before posting.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await createComment(postId, trimmed);
      onCommentsChange((prev) => [data.comment, ...prev]);
      setContent('');
    } catch (err) {
      setError(err.message || 'Unable to post comment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!commentToDelete) return;
    setDeleting(true);
    setError('');

    try {
      await deleteComment(commentToDelete._id);
      onCommentsChange((prev) => prev.filter((item) => item._id !== commentToDelete._id));
      setCommentToDelete(null);
    } catch (err) {
      setError(err.message || 'Unable to delete comment.');
      setCommentToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="comments-section" aria-labelledby="comments-heading">
      <h2 id="comments-heading" className="comments-heading">
        Comments ({comments.length})
      </h2>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {isAuthenticated ? (
        <form className="comment-form" onSubmit={handleCreateComment}>
          <div className="form-group">
            <label htmlFor="comment-input" className="form-label">
              Add a comment as {user.name}
            </label>
            <textarea
              id="comment-input"
              className="form-textarea comment-textarea"
              placeholder="Share your perspective..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={1000}
              required
            />
            <div className="form-hint">
              <span>Be thoughtful and constructive</span>
              <span>{content.length}/1000</span>
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </form>
      ) : (
        <div className="comment-login-prompt">
          Want to join the discussion?{' '}
          <Link to="/login" state={{ from: location }}>
            Log in
          </Link>{' '}
          or <Link to="/register">create an account</Link> to leave a comment.
        </div>
      )}

      {comments.length === 0 ? (
        <p className="article-date">No comments yet. Start the conversation above.</p>
      ) : (
        <div className="comments-list">
          {comments.map((comment) => {
            const authorName = comment.author?.name || 'Unknown User';
            const authorId = comment.author?._id || comment.author;
            const canDelete = Boolean(user && authorId && user._id === authorId);

            return (
              <article key={comment._id} className="comment-item">
                <div className="comment-header">
                  <div className="comment-author-meta">
                    <span className="avatar-circle" aria-hidden="true">
                      {getInitials(authorName)}
                    </span>
                    <span className="comment-author">{authorName}</span>
                    <span aria-hidden="true">·</span>
                    <time className="comment-date" dateTime={comment.createdAt}>
                      {formatDateTime(comment.createdAt)}
                    </time>
                  </div>

                  {canDelete && (
                    <button
                      type="button"
                      className="btn btn-ghost-danger"
                      onClick={() => setCommentToDelete(comment)}
                    >
                      Delete
                    </button>
                  )}
                </div>
                <p className="comment-body">{comment.content}</p>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(commentToDelete)}
        title="Delete comment"
        message="Are you sure you want to permanently remove this comment?"
        confirmLabel="Delete comment"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setCommentToDelete(null)}
      />
    </section>
  );
}
