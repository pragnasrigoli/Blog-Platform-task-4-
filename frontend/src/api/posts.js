import { apiRequest } from './client';

export function fetchPosts(search = '') {
  const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return apiRequest(`/posts${query}`);
}

export function fetchPostById(id) {
  return apiRequest(`/posts/${id}`);
}

export function createPost(payload) {
  return apiRequest('/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePost(id, payload) {
  return apiRequest(`/posts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deletePost(id) {
  return apiRequest(`/posts/${id}`, {
    method: 'DELETE',
  });
}
