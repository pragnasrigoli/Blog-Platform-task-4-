import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { assertOwner, assertValidId } from '../utils/validators.js';

export const getCommentsByPost = asyncHandler(async (req, res) => {
  assertValidId(req.params.postId, 'post');

  const postExists = await Post.exists({ _id: req.params.postId });
  if (!postExists) {
    throw new ApiError(404, 'Blog post not found.');
  }

  const comments = await Comment.find({ post: req.params.postId })
    .populate('author', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ comments });
});

export const createComment = asyncHandler(async (req, res) => {
  assertValidId(req.params.postId, 'post');

  const postExists = await Post.exists({ _id: req.params.postId });
  if (!postExists) {
    throw new ApiError(404, 'Blog post not found.');
  }

  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
  if (!content) {
    throw new ApiError(400, 'Comment content is required.');
  }

  const created = await Comment.create({
    content,
    post: req.params.postId,
    author: req.user._id,
  });

  const comment = await Comment.findById(created._id).populate('author', 'name email').lean();
  res.status(201).json({ comment });
});

export const deleteComment = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'comment');

  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    throw new ApiError(404, 'Comment not found.');
  }

  assertOwner(comment, req.user._id, 'comment');

  await comment.deleteOne();
  res.status(200).json({ message: 'Comment deleted successfully.' });
});
