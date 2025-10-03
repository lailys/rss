import { useEffect, useDeferredValue, useMemo } from 'react';
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import { setFeedItems } from '../store/slices/appSlice';
import { fetchFeed } from '../utils/rss';
import FeedCard from '../components/FeedCard';
import { makeSelectVisibleItems, selectActiveFeeds } from '../store/selectors';

const selectVisibleItems = makeSelectVisibleItems();

export default function FeedListPage() {
  const dispatch = useDispatch();

  const activeFeeds = useSelector(selectActiveFeeds, shallowEqual);
  const feedItemsById = useSelector((s) => s.feedItemsById, shallowEqual);
  const q = useSelector((s) => s.searchQuery);
  const qDeferred = useDeferredValue(q);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.all(
        activeFeeds.map(async (f) => {
          try {
            const data = await fetchFeed(f.url);
            if (!cancelled) {
              dispatch(setFeedItems({ feedId: f.id, items: data.items }));
            }
          } catch (e) {
            console.warn('feed error', f.url, e);
          }
        })
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [activeFeeds, dispatch]);

  const items = useSelector(
    (s) => selectVisibleItems(s, qDeferred),
    shallowEqual
  );
  useEffect(() => {
    console.log(items, '*******------*********');
  }, [items]);

  const cardPropsList = useMemo(() => {
    return items.map((it) => ({
      guid: it.guid || it.id || it.link,
      feedId: it._feedId,
      title: it.title,
      image: it.image,
      summary: it.summary,
      content: it.content,
      link: it.link,
      pubDate: it.pubDate,
      author: it.author,
    }));
  }, [items]);
  console.log(items, '&&&&&&&&&&&&&&&&&&&&&&&&');

  return (
    <div className='feed-list-wrapper'>
      <h2>Posts</h2>
      <div className='feed-list-wrapper-inner'>
        <section className='feed-list'>
          {cardPropsList.map((p) => (
            <FeedCard
              key={`${p.guid}_${p.feedId}_${p.image || 'no-image'}`}
              item={p}
              feedId={p.feedId}
            />
          ))}
        </section>

        {!cardPropsList.length && (
          <div className='warning'>
            No stories yet. Enable feeds above or add more in Settings.
          </div>
        )}
      </div>
    </div>
  );
}
