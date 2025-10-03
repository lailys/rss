import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import FeedCard from '../components/FeedCard';

export default function BookmarksPage() {
  const navigate = useNavigate();
  const user = useSelector((s) => s.user);
  const bookmarks = useSelector((s) => s.bookmarks);
  const items = Object.values(bookmarks);

  useEffect(() => {
    if (!user) {
      alert('Please sign in to access your bookmarks');
      navigate('/settings');
    }
  }, [user, navigate]);
  return (
    <div className='bookmark-list-wrapper'>
      <h2>Bookmarks</h2>
      <div className='bookmark-list-wrapper-inner'>
        {user ? (
          <section className='grid'>
            {items.map((it) => (
              <FeedCard
                key={it.guid || it.id || it.link}
                item={it}
                feedId={it._feedId || 'bm'}
              />
            ))}
          </section>
        ) : (
          <p className='warning'>Please sign in to view your bookmarks</p>
        )}
      </div>
    </div>
  );
}
