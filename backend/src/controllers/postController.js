import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { assertOwner, assertValidId } from '../utils/validators.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const getPosts = asyncHandler(async (req, res) => {
  const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
  const safeSearch = search ? escapeRegex(search) : '';
  const filter = safeSearch
    ? {
        $or: [
          { title: { $regex: safeSearch, $options: 'i' } },
          { content: { $regex: safeSearch, $options: 'i' } },
        ],
      }
    : {};

  const posts = await Post.find(filter)
    .populate('author', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const postIds = posts.map((post) => post._id);
  const commentCounts = postIds.length
    ? await Comment.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: '$post', count: { $sum: 1 } } },
      ])
    : [];

  const countMap = new Map(commentCounts.map((item) => [item._id.toString(), item.count]));
  const enrichedPosts = posts.map((post) => ({
    ...post,
    commentCount: countMap.get(post._id.toString()) || 0,
  }));

  res.status(200).json({ posts: enrichedPosts });
});

export const getPostById = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'post');

  const post = await Post.findById(req.params.id).populate('author', 'name email').lean();
  if (!post) {
    throw new ApiError(404, 'Blog post not found.');
  }

  const commentCount = await Comment.countDocuments({ post: post._id });
  res.status(200).json({ post: { ...post, commentCount } });
});

export const createPost = asyncHandler(async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

  if (!title || !content) {
    throw new ApiError(400, 'Title and content are required.');
  }

  const created = await Post.create({
    title,
    content,
    author: req.user._id,
  });

  const post = await Post.findById(created._id).populate('author', 'name email').lean();
  res.status(201).json({ post: { ...post, commentCount: 0 } });
});

export const updatePost = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'post');

  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new ApiError(404, 'Blog post not found.');
  }

  assertOwner(post, req.user._id, 'post');

  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

  if (!title || !content) {
    throw new ApiError(400, 'Title and content are required.');
  }

  post.title = title;
  post.content = content;
  await post.save();

  const updated = await Post.findById(post._id).populate('author', 'name email').lean();
  const commentCount = await Comment.countDocuments({ post: post._id });
  res.status(200).json({ post: { ...updated, commentCount } });
});

export const deletePost = asyncHandler(async (req, res) => {
  assertValidId(req.params.id, 'post');

  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new ApiError(404, 'Blog post not found.');
  }

  assertOwner(post, req.user._id, 'post');

  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();

  res.status(200).json({ message: 'Post deleted successfully.' });
});
