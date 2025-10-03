// src/components/SidebarFeedFilters.jsx
import { useState } from 'react';
import { useDispatch, useSelector, shallowEqual } from 'react-redux';
import {
  selectFeeds,
  selectSelectedFeedIds,
  selectCountsMap,
  selectTotalSelectedCount,
} from '../store/selectors';

export default function SidebarFeedFilters() {
  const dispatch = useDispatch();
  const feeds = useSelector(selectFeeds, shallowEqual);
  const selected = useSelector(selectSelectedFeedIds, shallowEqual);
  const countsMap = useSelector(selectCountsMap, shallowEqual);
  const totalSelected = useSelector(selectTotalSelectedCount);
  const user = useSelector((s) => s.user);

  const active = '#22c55e';
  const inactive = '#ffffff';

  // Debug logging
  console.log('SidebarFeedFilters - feeds:', feeds);
  console.log('SidebarFeedFilters - countsMap:', countsMap);
  console.log('SidebarFeedFilters - totalSelected:', totalSelected);

  const allIds = feeds.map((f) => f.id);
  const allChecked = selected.length === feeds.length;

  const selectAll = () => dispatch({ type: 'app/selectAllFeeds' });
  const selectNone = () => dispatch({ type: 'app/selectNoFeeds' });
  const setSelected = (ids) =>
    dispatch({ type: 'app/setSelectedFeedIds', payload: ids });

  const onClickAll = () => {
    if (allChecked) selectNone();
    else selectAll();
  };

  const onToggleOne = (id) => {
    if (allChecked) {
      setSelected(allIds.filter((x) => x !== id));
      return;
    }
    const set = new Set(selected);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    const next = [...set];
    if (next.length === allIds.length) selectAll();
    else setSelected(next);
  };

  return (
    <section className='sb-feeds-list' aria-label='Feed filters'>
      <div className='sidebar-section-title'>Feeds</div>
      <label className='feed-check'>
        <input type='checkbox' checked={allChecked} onChange={onClickAll} />
        <svg
          className='folder-icon'
          width='20'
          height='20'
          viewBox='0 0 20 20'
          fill={allChecked ? active : inactive}
        >
          <path
            d='M3 6C3 4.89543 3.89543 4 5 4H8.17157C8.70201 4 9.21071 4.21071 9.58579 4.58579L10.4142 5.41421C10.7893 5.78929 11.298 6 11.8284 6H15C16.1046 6 17 6.89543 17 8V14C17 15.1046 16.1046 16 15 16H5C3.89543 16 3 15.1046 3 14V6Z'
            stroke={allChecked ? active : inactive}
            strokeWidth='2'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
          <path
            d='M3 6L7 6'
            stroke={allChecked ? active : inactive}
            strokeWidth='2'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
        </svg>
        <span className='feed-name'>All</span>
        <span className='feed-count'>{totalSelected}</span>
      </label>
      <div className='sb-feeds-scroll'>
        {feeds.map((f) => {
          const isActive = allChecked || selected.includes(f.id);
          const count = countsMap[f.id] ?? 0;
          return (
            <label key={f.id} className='feed-check'>
              <input
                type='checkbox'
                checked={isActive}
                onChange={() => onToggleOne(f.id)}
              />
              <svg
                className='folder-icon'
                width='20'
                height='20'
                viewBox='0 0 20 20'
                fill={isActive ? active : inactive}
              >
                <path
                  d='M3 6C3 4.89543 3.89543 4 5 4H8.17157C8.70201 4 9.21071 4.21071 9.58579 4.58579L10.4142 5.41421C10.7893 5.78929 11.298 6 11.8284 6H15C16.1046 6 17 6.89543 17 8V14C17 15.1046 16.1046 16 15 16H5C3.89543 16 3 15.1046 3 14V6Z'
                  stroke={isActive ? active : inactive}
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                <path
                  d='M3 6L7 6'
                  stroke={isActive ? active : inactive}
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
              <span className='feed-name'>{f.title}</span>
              {count > 0 && <span className='feed-count'>{count}</span>}
            </label>
          );
        })}
      </div>
    </section>
  );
}
