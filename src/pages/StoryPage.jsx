import { useParams, Link } from 'react-router-dom';
import { useSelector, useDispatch, shallowEqual } from 'react-redux';
import { useMemo } from 'react';
import { toggleBookmark } from '../store/slices/appSlice';

const FALLBACK_SRC =
  'https://images.pexels.com/photos/4107145/pexels-photo-4107145.jpeg?auto=compress&cs=tinysrgb&w=1200';

export default function StoryPage() {
  const { feedId, id } = useParams();
  const dispatch = useDispatch();

  const selectedStory = useSelector((s) => s.selectedStory);
  const items = useSelector(
    (s) => s.feedItemsById?.[feedId] || [],
    shallowEqual
  );
  const bookmarks = useSelector((s) => s.bookmarks || {});

  const decodedId = useMemo(() => {
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }, [id]);
  function stripHtml(html) {
    if (!html) return '';
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  // Prefer selectedStory if it matches the route; otherwise find by guid/id/link; fallback to bookmarks
  const item = useMemo(() => {
    const matchSelected =
      selectedStory &&
      (selectedStory.guid || selectedStory.id || selectedStory.link) ===
        decodedId
        ? selectedStory
        : null;

    const matchStore =
      items.find((x) => (x.guid || x.id || x.link) === decodedId) || null;

    const matchBookmark = bookmarks[decodedId] || null;

    // Prefer the richest object: merge store copy (usually has full content) over selected
    if (matchSelected && matchStore) return { ...matchSelected, ...matchStore };

    return matchSelected || matchStore || matchBookmark;
  }, [selectedStory, items, decodedId, bookmarks]);

  if (!item) {
    return (
      <div className='detail'>
        <p>
          Story not found.{' '}
          <Link className='btn' to='/'>
            ← Back
          </Link>
        </p>
      </div>
    );
  }
  const plainTextContent = useMemo(() => {
    return stripHtml(item?.content || item?.summary || '');
  }, [item]);

  if (!item) {
    return (
      <div className='detail'>
        <p>
          Story not found.{' '}
          <Link className='btn' to='/'>
            ← Back
          </Link>
        </p>
      </div>
    );
  }
  const guid = item.guid || item.id || item.link;
  const isBookmarked = !!bookmarks[guid];
  const handleBookmark = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(
      toggleBookmark({
        guid,
        feedId,
        title: item.title,
        image: item.image,
        summary: item.summary,
        link: item.link,
        pubDate: item.pubDate,
        author: item.author,
        content: item.content,
      })
    );
  };

  const handleTwitterShare = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const tweetText = encodeURIComponent(
      `Check out this article: ${item.title}`
    );
    const tweetUrl = encodeURIComponent(item.link || window.location.href);
    const twitterUrl = `https://twitter.com/intent/tweet?text=${tweetText}&url=${tweetUrl}`;

    window.open(twitterUrl, '_blank', 'width=550,height=420');
  };

  const formattedDate = item.pubDate
    ? new Date(item.pubDate).toLocaleDateString(undefined, {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    : '';
  return (
    <article className='story-wrapper'>
      <div className='story-wrapper-inner'>
        <div className='story-hero'>
          <img
            src={item.image || FALLBACK_SRC}
            alt={item.title}
            loading='lazy'
            decoding='async'
            onError={(e) => {
              if (e.currentTarget.src !== FALLBACK_SRC)
                e.currentTarget.src = FALLBACK_SRC;
            }}
          />

          <div className='story-actions'>
            <button
              className={`feedly-bookmark-btn ${
                isBookmarked ? 'bookmarked' : ''
              }`}
              onClick={handleBookmark}
              title={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
            >
              <svg
                width='20'
                height='20'
                viewBox='0 0 24 24'
                fill='currentColor'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              >
                <path d='M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' />
              </svg>
            </button>

            <button
              className='feedly-twitter-btn'
              onClick={handleTwitterShare}
              title='Share on Twitter'
            >
              <svg
                width='20'
                height='20'
                viewBox='0 0 24 24'
                fill='currentColor'
                stroke='currentColor'
                strokeWidth='2'
                strokeLinecap='round'
                strokeLinejoin='round'
              >
                <path d='M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z' />
              </svg>
            </button>
          </div>
        </div>

        {/* Title + meta */}
        <div className='story-head'>
          <h1 className='story-title'>{item.title}</h1>
          <div className='story-meta'>
            <span className='story-source'>
              {item.author || item._source || 'Source'}
            </span>
            <span className='story-dot'>•</span>
            <span className='story-time'>{formattedDate}</span>
          </div>
        </div>

        <div
          className='story-body'
          dangerouslySetInnerHTML={{
            __html: item.content || item.summary || '',
          }}
        />
        {/* fixed toolbar pinned to viewport bottom */}
        <div
          className='story-actions-fixed'
          role='toolbar'
          aria-label='Story actions'
        >
          <div className='story-actions-fixed__inner'>
            <Link className='btn' to='/'>
              ← Back
            </Link>
            <a
              className='btn btn-primary'
              href={item.link}
              target='_blank'
              rel='noreferrer'
            >
              Read original ↗
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
