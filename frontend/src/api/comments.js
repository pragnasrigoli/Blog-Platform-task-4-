import { apiRequest } from './client';

export function fetchCommentsByPost(postId) {
  return apiRequest(`/posts/${postId}/comments`);
}

export function createComment(postId, content) {
  return apiRequest(`/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export function deleteComment(commentId) {
  return apiRequest(`/comments/${commentId}`, {
    method: 'DELETE',
  });
}
