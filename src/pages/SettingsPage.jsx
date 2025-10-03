import { useDispatch, useSelector } from 'react-redux';
import { addFeed, removeFeed, setUser } from '../store/slices/appSlice';
import { useState } from 'react';
import {
  signInWithPopup,
  GoogleAuthProvider,
  getAuth,
  signOut,
} from 'firebase/auth';
import '../firebase';

export default function SettingsPage() {
  const feeds = useSelector((s) => s.feeds);
  const user = useSelector((s) => s.user);
  const dispatch = useDispatch();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');

  function onAdd(e) {
    e.preventDefault();
    if (!user) {
      alert('Please sign in to add feeds');
      return;
    }
    if (!url) return;
    const id = (title || new URL(url).hostname)
      .replace(/[^a-z0-9]+/gi, '-')
      .toLowerCase();
    dispatch(addFeed({ id, title: title || url, url }));
    setTitle('');
    setUrl('');
  }

  async function login() {
    try {
      const provider = new GoogleAuthProvider();
      const auth = getAuth();
      const res = await signInWithPopup(auth, provider);
      const u = res.user;
      dispatch(
        setUser({
          uid: u.uid,
          name: u.displayName,
          email: u.email,
          photo: u.photoURL,
        })
      );
      console.log('User signed in successfully:', u.displayName);
    } catch (e) {
      console.error('Auth failed:', e);
      if (e.code === 'auth/popup-closed-by-user') {
        alert('Sign-in was cancelled. Please try again.');
      } else if (e.code === 'auth/popup-blocked') {
        alert(
          'Popup was blocked. Please allow popups for this site and try again.'
        );
      } else if (e.code === 'auth/unauthorized-domain') {
        alert('This domain is not authorized. Please contact support.');
      } else {
        alert(`Sign-in failed: ${e.message}`);
      }
    }
  }

  async function logout() {
    try {
      const auth = getAuth();
      await signOut(auth);
      dispatch(setUser(null));
    } catch (e) {
      console.error('Logout failed:', e);
    }
  }

  return (
    <div className='settings-wrapper'>
      <h2>Settings</h2>
      <div className='card' style={{ padding: 20 }}>
        <h3>Manage Feeds</h3>
        <form onSubmit={onAdd} className='row' style={{ gap: 8 }}>
          <input
            className='input'
            placeholder='Feed title (optional)'
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className='input'
            placeholder='https://example.com/rss.xml'
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <button className='btn btn-primary' type='submit'>
            Add
          </button>
        </form>
        <hr />
        <ul className='feeds-list-scrollable'>
          {feeds.map((f) => (
            <li
              key={f.id}
              className='row'
              style={{ justifyContent: 'space-between' }}
            >
              <span>
                {f.title} <span className='meta'>({f.url})</span>
              </span>
              <button
                className='btn'
                onClick={() => {
                  if (!user) {
                    alert('Please sign in to remove feeds');
                    return;
                  }
                  dispatch(removeFeed(f.id));
                }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className='card' style={{ padding: 20, marginTop: 16 }}>
        <h3>Account</h3>
        {user ? (
          <div className='row'>
            <img
              src={user.photo}
              width='32'
              height='32'
              style={{ borderRadius: 8 }}
              alt={user.name}
            />
            <div>
              {user.name} <span className='meta'>({user.email})</span>
            </div>
            <button className='btn' onClick={logout}>
              Sign out
            </button>
          </div>
        ) : (
          <div className='row'>
            <button className='btn btn-primary' onClick={login}>
              Sign in with Google
            </button>
            <span className='meta'>
              Sign in to sync your bookmarks across devices.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
