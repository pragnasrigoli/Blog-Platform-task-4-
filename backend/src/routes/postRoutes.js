import { Router } from 'express';
import {
  createPost,
  deletePost,
  getPostById,
  getPosts,
  updatePost,
} from '../controllers/postController.js';
import { createComment, getCommentsByPost } from '../controllers/commentController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', getPosts);
router.post('/', protect, createPost);
router.get('/:id', getPostById);
router.put('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

router.get('/:postId/comments', getCommentsByPost);
router.post('/:postId/comments', protect, createComment);

export default router;
