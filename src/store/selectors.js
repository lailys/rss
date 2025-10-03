import { createSelector } from '@reduxjs/toolkit';

export const selectFeeds           = s => s.feeds;
export const selectSelectedFeedIds = s => s.selectedFeedIds;
export const selectFeedItemsById   = s => s.feedItemsById;
export const selectSearchQuery     = s => s.searchQuery ?? '';

export const selectActiveFeeds = createSelector(
  [selectFeeds, selectSelectedFeedIds],
  (feeds, ids) => feeds.filter(f => ids.includes(f.id))
);

// per-feed count as a map { id: number }
export const selectCountsMap = createSelector(
  [selectFeedItemsById, selectFeeds],
  (byId, feeds) => {
    const m = {};
    for (const f of feeds) {
      m[f.id] = byId?.[f.id]?.length ?? 0;
    }
    console.log('selectCountsMap - byId:', byId);
    console.log('selectCountsMap - feeds:', feeds);
    console.log('selectCountsMap - result:', m);
    return m;
  }
);

// total across selected feeds
export const selectTotalSelectedCount = createSelector(
  [selectSelectedFeedIds, selectCountsMap],
  (ids, map) => ids.reduce((sum, id) => sum + (map[id] ?? 0), 0)
);

// visible items selector (optional, if needed elsewhere)
export const makeSelectVisibleItems = () => createSelector(
  [selectActiveFeeds, selectFeedItemsById, (_, q='') => q.toLowerCase()],
  (activeFeeds, byId, q) => {
    const all = activeFeeds.flatMap(f => (byId[f.id] || []).map(it => ({ ...it, _feedId: f.id, _source: f.title })));
    const filtered = q ? all.filter(x => (x.title||'').toLowerCase().includes(q)) : all;
    return filtered.sort((a,b)=> new Date(b.pubDate||0) - new Date(a.pubDate||0));
  }
);
