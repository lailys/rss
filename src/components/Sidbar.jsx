// src/components/Sidebar.jsx
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setSearchQuery } from '../store/slices/appSlice';
import SidebarNavBar from './SidebarNavBar.jsx';
import SidebarFeedFilters from './SidebarFeedFilters.jsx';

export default function Sidebar({ className = '', onClose }) {
  const dispatch = useDispatch();
  const searchQuery = useSelector((s) => s.searchQuery);

  return (
    <aside className={`sidebar ${className}`} aria-label='Primary'>
      <div className='sb-logo'>
        <Link className='brand' to='/' onClick={onClose}>
          <span className='logo' aria-hidden />
          <span className='brand-title'>PulseReader</span>
        </Link>
        <button
          className='sidebar-close'
          onClick={onClose}
          aria-label='Close menu'
        >
          ×
        </button>
      </div>
      <div className='sb-search-wrap'>
        <input
          className='sb-search'
          placeholder='Search headlines…'
          value={searchQuery}
          onChange={(e) => dispatch(setSearchQuery(e.target.value))}
          aria-label='Search headlines'
        />
      </div>
      <SidebarNavBar onClose={onClose} />
      {/* <hr className='sb-sep' aria-hidden /> */}
      <SidebarFeedFilters />
    </aside>
  );
}
