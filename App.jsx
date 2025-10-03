import { Suspense, lazy } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import Header from './components/Header';
import { useDispatch, useSelector } from 'react-redux';
import { setSearchQuery } from './store/slices/appSlice';
import './App.css';

const FeedListPage = lazy(() => import('./pages/FeedListPage.jsx'));
const StoryPage = lazy(() => import('./pages/StoryPage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const BookmarksPage = lazy(() => import('./pages/BookmarksPage.jsx'));

export default function App() {
  const dispatch = useDispatch();
  const searchQuery = useSelector((s) => s.searchQuery);

  return (
    <div className='app-shell'>
      {/* Sidebar */}
      <aside className='sidebar' aria-label='Primary'>
        <div className='sb-logo'>
          <Link className='brand' to='/'>
            <span className='logo' aria-hidden />
            <span className='brand-title'>PulseReader</span>
          </Link>
        </div>

        {/* Optional: enable search by uncommenting */}
        <div className='sb-search-wrap'>
          <input
            className='sb-search'
            placeholder='Search headlines…'
            value={searchQuery}
            onChange={(e) => dispatch(setSearchQuery(e.target.value))}
            aria-label='Search headlines'
          />
        </div>

        {/* <hr className='sb-sep' /> */}

        <section className='sb-feeds' aria-label='Feed filters'>
          <h4 className='sidebar-section-title'>Settings</h4>
          {/* <Header /> */}
        </section>

        {/* <hr className='sb-sep' /> */}

        <nav className='sb-bottom' aria-label='Utilities'>
          <Link className='sb-link' to='/bookmarks'>
            Bookmarks
          </Link>
          {/* <Link className='sb-link' to='/settings'>Settings</Link> */}
        </nav>
      </aside>

      {/* Main */}
      {/* <main className='main' role='main'>
        <Suspense fallback={<p className='loading'>Loading…</p>}>
          <Routes>
            <Route path='/' element={<FeedListPage />} />
            <Route path='/story/:feedId/:id' element={<StoryPage />} />
            <Route path='/settings' element={<SettingsPage />} />
            <Route path='/bookmarks' element={<BookmarksPage />} />
          </Routes>
        </Suspense>
      </main> */}
    </div>
  );
}
