// App.jsx
import { Suspense, lazy, useState } from 'react';
import { Routes, Route, Link, NavLink } from 'react-router-dom'; // 👈 add NavLink
import Header from './components/Header';
import { useDispatch, useSelector } from 'react-redux';
import { setSearchQuery } from './store/slices/appSlice';
import './App.css';
import SidebarFeedFilters from './components/SidebarFeedFilters.jsx';
import SidebarNavBar from './components/SidebarNavBar.jsx';
import Sidebar from './components/Sidbar.jsx';

const FeedListPage = lazy(() => import('./pages/FeedListPage.jsx'));
const StoryPage = lazy(() => import('./pages/StoryPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const BookmarksPage = lazy(() => import('./pages/BookmarksPage.jsx'));

export default function App() {
  const dispatch = useDispatch();
  const searchQuery = useSelector((s) => s.searchQuery);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className='app-shell'>
      {sidebarOpen && (
        <div className='sidebar-backdrop' onClick={closeSidebar}></div>
      )}
      <Sidebar className={sidebarOpen ? 'open' : ''} onClose={closeSidebar} />
      <main className='main' role='main'>
        <button
          className='mobile-menu-toggle'
          onClick={toggleSidebar}
          aria-label='Toggle menu'
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
        <Suspense fallback={<p className='loading'>Loading…</p>}>
          <Routes>
            <Route path='/' element={<FeedListPage />} />
            <Route path='/feeds' element={<FeedListPage />} />
            <Route path='/story/:feedId/:id' element={<StoryPage />} />
            <Route path='/settings' element={<SettingsPage />} />
            <Route path='/bookmarks' element={<BookmarksPage />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
