import { Link, useNavigate } from 'react-router-dom';
import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleBookmark, setSelectedStory } from '../store/slices/appSlice';

// Simple image cache to prevent re-loading
const imageCache = new Map();

// Function to clear cache for a specific URL
const clearImageCache = (url) => {
  if (url) {
    const proxiedUrl = `https://images.weserv.nl/?url=${encodeURIComponent(
      url
    )}`;
    imageCache.delete(proxiedUrl);
  }
};

function FeedCardBase({ item, feedId }) {
  const FALLBACK_SRC =
    'https://images.pexels.com/photos/4107145/pexels-photo-4107145.jpeg?auto=compress&cs=tinysrgb&w=800';

  const [imageSrc, setImageSrc] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  // sign-in message no longer shown inline; we redirect instead
  const prevImageRef = useRef(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const bookmarks = useSelector((s) => s.bookmarks || []);
  const user = useSelector((s) => s.user);
  const guid = item.guid || item.id || item.link;

  const isBookmarked =
    user &&
    (Array.isArray(bookmarks)
      ? bookmarks.some((b) => b.guid === guid && b.feedId === feedId)
      : !!bookmarks[guid]);

  // Handle image loading and caching
  useEffect(() => {
    // Check if image has changed
    const imageChanged = prevImageRef.current !== item.image;

    if (imageChanged) {
      // Clear cache for the previous image if it exists
      if (prevImageRef.current) {
        clearImageCache(prevImageRef.current);
      }

      // Update the ref
      prevImageRef.current = item.image;

      // Always reset states when image changes
      setImageError(false);
      setImageLoaded(false);
    }

    if (!item.image) {
      setImageSrc(FALLBACK_SRC);
      setImageLoaded(true);
      setImageError(false);
      return;
    }

    const proxiedUrl = getProxiedImageUrl(item.image);

    // Set the new image source immediately
    setImageSrc(proxiedUrl);

    // Check if image is already cached (but only for the same URL)
    if (imageCache.has(proxiedUrl)) {
      const cachedResult = imageCache.get(proxiedUrl);
      setImageSrc(cachedResult.src);
      setImageLoaded(true);
      setImageError(cachedResult.error);
      return;
    }

    // Preload the image to check if it's valid
    const img = new Image();
    img.onload = () => {
      setImageLoaded(true);
      setImageError(false);
      // Cache successful load
      imageCache.set(proxiedUrl, { src: proxiedUrl, error: false });
    };
    img.onerror = () => {
      setImageError(true);
      setImageLoaded(true);
      setImageSrc(FALLBACK_SRC);
      // Cache error state
      imageCache.set(proxiedUrl, { src: FALLBACK_SRC, error: true });
    };
    img.src = proxiedUrl;
  }, [item.image, item.guid]); // Add guid to dependencies to force re-render

  const handleBookmark = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      alert('Please sign in to bookmark articles');
      navigate('/settings');
      return;
    }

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
  const handleOpen = () => {
    dispatch(setSelectedStory({ ...item, feedId, guid }));
  };

  const handleTwitterShare = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      alert('Please sign in to share articles');
      navigate('/settings');
      return;
    }

    const tweetText = encodeURIComponent(
      `Check out this article: ${item.title}`
    );
    const tweetUrl = encodeURIComponent(item.link || window.location.href);
    const twitterUrl = `https://twitter.com/intent/tweet?text=${tweetText}&url=${tweetUrl}`;

    window.open(twitterUrl, '_blank', 'width=550,height=420');
  };

  const getProxiedImageUrl = (url) => {
    if (!url) return FALLBACK_SRC;
    return `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const diff = Date.now() - d.getTime();
    const h = Math.floor(diff / 36e5);
    if (h < 1) return 'Just now';
    if (h < 24) return `${h}h`;
    const days = Math.floor(h / 24);
    if (days < 7) return `${days}d`;
    return d.toLocaleDateString();
  };

  return (
    <article className='feedly-card'>
      <Link
        to={`/story/${feedId}/${encodeURIComponent(guid)}`}
        className='feedly-card-link'
        onClick={handleOpen}
      >
        <div className='feedly-card-image-wrapper'>
          <img
            className='feedly-card-image'
            src={imageSrc || FALLBACK_SRC}
            alt={item.title}
            loading='eager'
            decoding='async'
            style={{
              opacity: imageLoaded ? 1 : 0.7,
              transition: 'opacity 0.3s ease',
            }}
            onLoad={() => setImageLoaded(true)}
            onError={() => {
              if (!imageError) {
                setImageError(true);
                setImageSrc(FALLBACK_SRC);
                setImageLoaded(true);
              }
            }}
          />
          {!imageLoaded && imageSrc && !imageError && (
            <div className='image-loading-indicator'>
              <div className='loading-spinner'></div>
            </div>
          )}
          <h3 className='feedly-card-title-overlay'>{item.title}</h3>

          <div className='feedly-card-actions'>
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

        <div className='feedly-card-content'>
          {item.summary && (
            <p className='feedly-card-summary'>
              {strip(item.summary).slice(0, 150)}…
            </p>
          )}
          <div className='feedly-card-meta'>
            <span className='feedly-card-source'>
              {item.author || 'Source'}
            </span>
            <span className='feedly-card-separator'>•</span>
            <span className='feedly-card-time'>{formatDate(item.pubDate)}</span>
            <span className='feedly-card-readmore'>Read Me →</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

function strip(html = '') {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d.textContent || '';
}

const propsAreEqual = (a, b) => {
  // Always re-render if image changes
  if (a.item?.image !== b.item?.image) {
    return false;
  }

  // Re-render if other important props change
  return (
    a.item?.guid === b.item?.guid &&
    a.feedId === b.feedId &&
    a.item?.title === b.item?.title &&
    a.item?.summary === b.item?.summary &&
    a.item?.link === b.item?.link
  );
};

export default React.memo(FeedCardBase, propsAreEqual);
