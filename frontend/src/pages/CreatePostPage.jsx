import { useNavigate } from 'react-router-dom';
import { createPost } from '../api/posts';
import PostForm from '../components/PostForm';

export default function CreatePostPage() {
  const navigate = useNavigate();

  async function handleCreate(payload) {
    const data = await createPost(payload);
    navigate(`/posts/${data.post._id}`);
  }

  return (
    <div className="container">
      <PostForm
        heading="Write a new post"
        subtitle="Share an idea, guide, or perspective with the community."
        submitLabel="Publish Post"
        submittingLabel="Publishing..."
        onSubmit={handleCreate}
        onCancel={() => navigate('/')}
      />
    </div>
  );
}
