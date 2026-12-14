import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Post from '../src/models/Post.js';
import Comment from '../src/models/Comment.js';

let mongoServer;

before(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret-key-12345';
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Post.deleteMany({}), Comment.deleteMany({})]);
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

async function registerAndGetAuth(userData) {
  const res = await request(app).post('/api/auth/register').send(userData);
  return res;
}

describe('Health and Database Connectivity', () => {
  it('reports ok and connected database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });
});

describe('Authentication API', () => {
  it('registers a user with hashed password, logs in, and returns /me', async () => {
    const regRes = await registerAndGetAuth({
      name: 'Alice Writer',
      email: 'alice@example.com',
      password: 'password123',
    });

    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.name, 'Alice Writer');
    assert.equal(regRes.body.user.email, 'alice@example.com');
    assert.equal(regRes.body.user.password, undefined);

    const dbUser = await User.findOne({ email: 'alice@example.com' }).select('+password');
    assert.ok(dbUser);
    assert.notEqual(dbUser.password, 'password123');
    assert.ok(dbUser.password.startsWith('$2'));

    const dupRes = await registerAndGetAuth({
      name: 'Alice Duplicate',
      email: 'alice@example.com',
      password: 'password123',
    });
    assert.equal(dupRes.status, 409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrongpassword',
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'alice@example.com');

    const unauthMe = await request(app).get('/api/auth/me');
    assert.equal(unauthMe.status, 401);
  });
});

describe('Blog Posts API & Authorization', () => {
  it('supports creating, listing, searching, reading, editing, and deleting posts with ownership checks', async () => {
    const alice = await registerAndGetAuth({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
    const bob = await registerAndGetAuth({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
    });

    const aliceToken = alice.body.token;
    const bobToken = bob.body.token;

    const unauthCreate = await request(app).post('/api/posts').send({
      title: 'Unauthorized Post',
      content: 'Should fail without JWT token.',
    });
    assert.equal(unauthCreate.status, 401);

    const createRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Getting Started with MERN',
        content: 'Building full-stack apps with MongoDB, Express, React, and Node.js.',
      });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.post.title, 'Getting Started with MERN');
    assert.equal(createRes.body.post.author.name, 'Alice');
    const postId = createRes.body.post._id;

    const listRes = await request(app).get('/api/posts');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.posts.length, 1);
    assert.equal(listRes.body.posts[0].commentCount, 0);

    const searchMatch = await request(app).get('/api/posts?search=MERN');
    assert.equal(searchMatch.status, 200);
    assert.equal(searchMatch.body.posts.length, 1);

    const searchNoMatch = await request(app).get('/api/posts?search=nonexistent');
    assert.equal(searchNoMatch.status, 200);
    assert.equal(searchNoMatch.body.posts.length, 0);

    const getOneRes = await request(app).get(`/api/posts/${postId}`);
    assert.equal(getOneRes.status, 200);
    assert.equal(getOneRes.body.post.title, 'Getting Started with MERN');

    const bobEditRes = await request(app)
      .put(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({
        title: 'Hacked Title',
        content: 'Bob should not be allowed to edit Alice post.',
      });
    assert.equal(bobEditRes.status, 403);

    const aliceEditRes = await request(app)
      .put(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Mastering the MERN Stack',
        content: 'Updated comprehensive guide for building modern web apps.',
      });
    assert.equal(aliceEditRes.status, 200);
    assert.equal(aliceEditRes.body.post.title, 'Mastering the MERN Stack');

    const bobDeleteRes = await request(app)
      .delete(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    assert.equal(bobDeleteRes.status, 403);

    const aliceDeleteRes = await request(app)
      .delete(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(aliceDeleteRes.status, 200);

    const afterDeleteRes = await request(app).get(`/api/posts/${postId}`);
    assert.equal(afterDeleteRes.status, 404);
  });
});

describe('Comments API & Ownership', () => {
  it('allows authenticated users to add comments, shows author & date, enforces delete ownership, and cascades on post delete', async () => {
    const alice = await registerAndGetAuth({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
    const bob = await registerAndGetAuth({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
    });

    const postRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${alice.body.token}`)
      .send({
        title: 'Comments Test Post',
        content: 'Testing comment creation, listing, and deletion.',
      });
    const postId = postRes.body.post._id;

    const unauthComment = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .send({ content: 'Guest comment' });
    assert.equal(unauthComment.status, 401);

    const bobCommentRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${bob.body.token}`)
      .send({ content: 'Great article, Alice!' });
    assert.equal(bobCommentRes.status, 201);
    assert.equal(bobCommentRes.body.comment.author.name, 'Bob');
    assert.ok(bobCommentRes.body.comment.createdAt);
    const bobCommentId = bobCommentRes.body.comment._id;

    const aliceCommentRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${alice.body.token}`)
      .send({ content: 'Thanks for reading!' });
    assert.equal(aliceCommentRes.status, 201);

    const commentsList = await request(app).get(`/api/posts/${postId}/comments`);
    assert.equal(commentsList.status, 200);
    assert.equal(commentsList.body.comments.length, 2);

    const postsWithCount = await request(app).get('/api/posts');
    assert.equal(postsWithCount.body.posts[0].commentCount, 2);

    const aliceDeletesBobComment = await request(app)
      .delete(`/api/comments/${bobCommentId}`)
      .set('Authorization', `Bearer ${alice.body.token}`);
    assert.equal(aliceDeletesBobComment.status, 403);

    const bobDeletesOwnComment = await request(app)
      .delete(`/api/comments/${bobCommentId}`)
      .set('Authorization', `Bearer ${bob.body.token}`);
    assert.equal(bobDeletesOwnComment.status, 200);

    const remainingComments = await request(app).get(`/api/posts/${postId}/comments`);
    assert.equal(remainingComments.body.comments.length, 1);

    await request(app)
      .delete(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${alice.body.token}`);

    const orphanedComments = await Comment.countDocuments({ post: postId });
    assert.equal(orphanedComments, 0);
  });
});
