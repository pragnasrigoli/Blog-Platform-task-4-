import { Link } from 'react-router-dom';
import { createExcerpt, formatDate, getInitials } from '../utils/formatDate';

export default function PostCard({ post }) {
  const authorName = post.author?.name || 'Unknown Author';
  const commentLabel = post.commentCount === 1 ? '1 comment' : `${post.commentCount || 0} comments`;

  return (
    <article className="post-card">
      <div>
        <div className="post-card-meta">
          <span className="avatar-circle" aria-hidden="true">
            {getInitials(authorName)}
          </span>
          <span>{authorName}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
        </div>

        <h2 className="post-card-title">
          <Link to={`/posts/${post._id}`}>{post.title}</Link>
        </h2>

        <p className="post-card-excerpt">{createExcerpt(post.content)}</p>
      </div>

      <div className="post-card-footer">
        <span>{commentLabel}</span>
        <Link to={`/posts/${post._id}`} className="read-more-link">
          Read article →
        </Link>
      </div>
    </article>
  );
}
