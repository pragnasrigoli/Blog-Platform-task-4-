import { useState } from 'react';

export default function PostForm({
  heading,
  subtitle,
  initialTitle = '',
  initialContent = '',
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (trimmedTitle.length < 3) {
      setError('Title must be at least 3 characters long.');
      return;
    }

    if (trimmedContent.length < 10) {
      setError('Content must be at least 10 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ title: trimmedTitle, content: trimmedContent });
    } catch (err) {
      setError(err.message || 'Could not save the blog post.');
      setSubmitting(false);
    }
  }

  return (
    <section className="form-card">
      <h1>{heading}</h1>
      <p className="form-subtitle">{subtitle}</p>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="post-title" className="form-label">
            Title
          </label>
          <input
            id="post-title"
            type="text"
            className="form-input"
            placeholder="Write a clear, engaging headline..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={180}
            required
          />
          <div className="form-hint">
            <span>Minimum 3 characters</span>
            <span>{title.length}/180</span>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="post-content" className="form-label">
            Content
          </label>
          <textarea
            id="post-content"
            className="form-textarea"
            placeholder="Share your thoughts, tutorial, or story..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
          <div className="form-hint">
            <span>Minimum 10 characters</span>
            <span>{content.trim().length} characters</span>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? submittingLabel : submitLabel}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
