// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: 'AIzaSyA8i-I2JbkTRFPeGM4VIGjGatxwu-doOl8',
  authDomain: 'rss-reader-92e22.firebaseapp.com',
  projectId: 'rss-reader-92e22',
  storageBucket: 'rss-reader-92e22.firebasestorage.app',
  messagingSenderId: '857060601303',
  appId: '1:857060601303:web:ff8dd44ee4199122f5af92',
  measurementId: 'G-YV8KHZQ5SD',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Initialize Analytics only if supported and in production
let analytics = null;
if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported && process.env.NODE_ENV === 'production') {
      analytics = getAnalytics(app);
    }
  });
}

// Export auth for use in other components
export { auth };
