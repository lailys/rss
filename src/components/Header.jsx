// src/components/Header.jsx
import { useSelector, useDispatch, shallowEqual } from 'react-redux';
import { setSelectedFeedIds } from '../store/slices/appSlice';
import React from 'react';

export default React.memo(function Header() {
  const dispatch = useDispatch();
  const feeds = useSelector((s) => s.feeds, shallowEqual);
  const selected = useSelector((s) => s.selectedFeedIds, shallowEqual);

  const toggle = (id) => {
    const set = new Set(selected);
    set.has(id) ? set.delete(id) : set.add(id);
    dispatch(setSelectedFeedIds([...set]));
  };

  return (
    <div className='feed-controls'>
      {feeds.map((f) => (
        <label key={f.id} className='feed-pill'>
          {/* hide the checkbox, style the pill via CSS */}
          <input
            type='checkbox'
            checked={selected.includes(f.id)}
            onChange={() => toggle(f.id)}
          />
          <span>{f.title}</span>
        </label>
      ))}
    </div>
  );
});
