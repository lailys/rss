// components/SidebarNavBar.jsx
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function SidebarNavBar({ onClose }) {
  const { pathname } = useLocation();
  const user = useSelector((s) => s.user);

  const active = '#ffffff';
  const inactive = '#ffffff';

  const feedsActive =
    pathname === '/' || pathname === '/feeds' || pathname.startsWith('/feeds/');

  return (
    <nav className='sb-bottom' aria-label='Utilities'>
      <div className='sb-rail'>
        <Link
          to='/feeds'
          className={`sb-item${feedsActive ? ' is-active' : ''}`}
          style={{ color: feedsActive ? active : inactive }}
          aria-label='Feeds'
          title='Feeds'
          onClick={onClose}
        >
          <svg className='sb-item-icon' viewBox='0 0 24 24' aria-hidden='true'>
            <rect x='4' y='5' width='16' height='3' rx='1' />
            <rect x='4' y='10.5' width='16' height='3' rx='1' />
            <rect x='4' y='16' width='16' height='3' rx='1' />
          </svg>
          <span className='sb-item-label'>Posts</span>
        </Link>
        <NavLink
          to='/bookmarks'
          className={({ isActive }) => `sb-item${isActive ? ' is-active' : ''}`}
          style={({ isActive }) => ({
            color: isActive ? active : inactive,
          })}
          aria-label='Bookmarks'
          title='Bookmarks'
          onClick={onClose}
        >
          <svg className='sb-item-icon' viewBox='0 0 24 24' aria-hidden='true'>
            <path d='M7 4h10a1 1 0 0 1 1 1v15l-6-3-6 3V5a1 1 0 0 1 1-1z' />
          </svg>
          <span className='sb-item-label'>Bookmarks</span>
        </NavLink>
        <NavLink
          to='/settings'
          className={({ isActive }) => `sb-item${isActive ? ' is-active' : ''}`}
          style={({ isActive }) => ({
            color: isActive ? active : inactive,
          })}
          aria-label='Settings'
          title='Settings'
          onClick={onClose}
        >
          <svg className='sb-item-icon' viewBox='0 0 24 24' aria-hidden='true'>
            <path d='M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z' />
            <path d='M3 12a9 9 0 0 0 .14 1.6l2.3.5a6.9 6.9 0 0 0 .7 1.7l-1.4 2a9 9 0 0 0 2.3 2.3l2-1.4a6.9 6.9 0 0 0 1.7.7l.5 2.3A9 9 0 0 0 12 21a9 9 0 0 0 1.6-.14l.5-2.3a6.9 6.9 0 0 0 1.7-.7l2 1.4a9 9 0 0 0 2.3-2.3l-1.4-2a6.9 6.9 0 0 0 .7-1.7l2.3-.5A9 9 0 0 0 21 12c0-.54-.05-1.07-.14-1.6l-2.3-.5a6.9 6.9 0 0 0-.7-1.7l1.4-2a9 9 0 0 0-2.3-2.3l-2 1.4a6.9 6.9 0 0 0-1.7-.7l-.5-2.3A9 9 0 0 0 12 3c-.54 0-1.07.05-1.6.14l-.5 2.3a6.9 6.9 0 0 0-1.7.7l-2-1.4A9 9 0 0 0 3.9 7.1l1.4 2a6.9 6.9 0 0 0-.7 1.7l-2.3.5A9 9 0 0 0 3 12z' />
          </svg>
          <span className='sb-item-label'>Settings</span>
        </NavLink>
      </div>
    </nav>
  );
}
