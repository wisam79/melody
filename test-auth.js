const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');

// we just want to see what happens when we initialize auth
// Since we don't have window, we can't easily test popup.
