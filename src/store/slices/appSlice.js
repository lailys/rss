import { createSlice } from '@reduxjs/toolkit';

/* ------------------ Defaults ------------------ */
const defaultFeeds = [
  { id: 'techcrunch', title: 'TechCrunch',  url: 'https://techcrunch.com/feed/' },
  { id: 'theverge',   title: 'The Verge',   url: 'https://www.theverge.com/rss/index.xml' },
  { id: 'hn',         title: 'Hacker News', url: 'https://hnrss.org/frontpage' },
];

/* ------------------ Persistence helpers ------------------ */
const STORAGE_KEY = 'rss_state';

// a lightweight fingerprint so changes in defaults invalidate old feed lists
const FEEDS_FINGERPRINT = JSON.stringify(defaultFeeds.map(f => `${f.id}|${f.url}`));

function readPersisted() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

function intersectIds(ids, feeds) {
  if (!Array.isArray(ids)) return undefined;
  const set = new Set(feeds.map(f => f.id));
  return ids.filter(id => set.has(id));
}

/* ------------------ Bootstrap state ------------------ */
const persisted = readPersisted();
const defaultsChanged = persisted.feedsFingerprint !== FEEDS_FINGERPRINT;

// If defaults changed, we replace the feed list with the code defaults.
// We also keep the user's selection only where it overlaps; if no prior
// selection exists, we default to “all of the new defaults”.
const feeds = defaultsChanged ? defaultFeeds : (persisted.feeds || defaultFeeds);

const persistedSelected = intersectIds(persisted.selectedFeedIds, feeds);
const selectedFeedIds =
  defaultsChanged
    ? (persistedSelected ?? feeds.map(f => f.id))
    : (persistedSelected === undefined ? feeds.map(f => f.id) : persistedSelected);

const initialState = {
  feeds,
  selectedFeedIds,
  feedItemsById: persisted.feedItemsById || {},
  feedHydrationStatus: persisted.feedHydrationStatus || {}, 
  bookmarks: persisted.bookmarks || {},
  user: persisted.user || null,
  searchQuery: persisted.searchQuery ?? '',
  selectedStory: persisted.selectedStory ?? null,
  feedsFingerprint: FEEDS_FINGERPRINT,
};

/* ------------------ Slice ------------------ */
const slice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setFeedItems(state, { payload }) {          
      state.feedItemsById[payload.feedId] = payload.items;
    },
    addFeed(state, { payload }) {              
      if (!state.feeds.find(f => f.url === payload.url)) {
        state.feeds.push(payload);
        const hadAllSelected = state.selectedFeedIds.length === state.feeds.length - 1;
        if (hadAllSelected) state.selectedFeedIds.push(payload.id);
        // Initialize empty feed items for the new feed
        state.feedItemsById[payload.id] = [];
      }
      state.feedsFingerprint = JSON.stringify(state.feeds.map(f => `${f.id}|${f.url}`));
    },
    removeFeed(state, { payload: id }) {
      state.feeds = state.feeds.filter(f => f.id !== id);
      state.selectedFeedIds = state.selectedFeedIds.filter(x => x !== id);
      delete state.feedItemsById[id];
      state.feedsFingerprint = JSON.stringify(state.feeds.map(f => `${f.id}|${f.url}`));
    },

    setSelectedFeedIds(state, { payload }) {
      state.selectedFeedIds = Array.isArray(payload) ? payload : [];
    },

    toggleBookmark(state, { payload }) {
      const guid = payload.guid || payload.id || payload.link;
      if (state.bookmarks[guid]) delete state.bookmarks[guid];
      else state.bookmarks[guid] = payload;
    },

    setUser(state, { payload }) { state.user = payload; },
    setSearchQuery(state, { payload }) { state.searchQuery = payload; },
    setSelectedStory(state, { payload }) { state.selectedStory = payload; },

    toggleFeed(state, { payload: feedId }) {
      const set = new Set(state.selectedFeedIds);
      if (set.has(feedId)) set.delete(feedId);
      else set.add(feedId);
      state.selectedFeedIds = [...set];
    },
    selectAllFeeds(state) {
      state.selectedFeedIds = state.feeds.map(f => f.id);
    },
    selectNoFeeds(state) {
      state.selectedFeedIds = [];
    },
    setFeedHydrationStatus(state, { payload }) { // { feedId, status }
  state.feedHydrationStatus[payload.feedId] = payload.status;
},
  },
});

/* ------------------ Exports ------------------ */
export const {
  setFeedItems,
  addFeed,
  removeFeed,
  setSelectedFeedIds,
   setFeedHydrationStatus,
  toggleBookmark,
  setUser,
  setSearchQuery,
  setSelectedStory,
  toggleFeed,
  selectAllFeeds,
  selectNoFeeds,
} = slice.actions;

/* ------------------ Persist on every change ------------------ */
export default function reducer(state, action) {
  const next = slice.reducer(state, action);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      feeds: next.feeds,
      selectedFeedIds: next.selectedFeedIds,
      feedItemsById: next.feedItemsById,
      feedHydrationStatus: next.feedHydrationStatus || {},
      bookmarks: next.bookmarks,
      user: next.user,
      searchQuery: next.searchQuery,
      selectedStory: next.selectedStory,
      feedsFingerprint: next.feedsFingerprint ?? FEEDS_FINGERPRINT,
    }));
  } catch {}
  return next;
}

