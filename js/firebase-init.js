    import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
    import { getAuth, initializeAuth, browserSessionPersistence, browserLocalPersistence, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
    import { getFirestore, doc, getDoc, setDoc, deleteDoc, onSnapshot, collection, writeBatch, updateDoc, increment, runTransaction } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

    /**
     * [مكان الربط المخصص للمعلم - Mr/Walid Mahmoud]
     * عند رفع المنصة على استضافة مجانية خارجية (مثل Netlify أو GitHub Pages)،
     * إذا أردت أن تُحفظ حسابات ودرجات الطلاب عن بُعد وتظهر في لوحة تحكم المعلم:
     * 1. أنشئ مشروعًا مجانيًا على console.firebase.google.com وفعّل (Email/Password Auth) و (Firestore).
     * 2. الصق بيانات التهيئة (firebaseConfig) داخل الكائن التالي مكان القيم الفارغة:
     */
    const CUSTOM_FIREBASE_CONFIG = {
      apiKey: "AIzaSyCWY9GlGjJ60fdpAYo7waUn5iORfR41t00",
      authDomain: "ict-walid.firebaseapp.com",
      projectId: "ict-walid",
      storageBucket: "ict-walid.firebasestorage.app",
      messagingSenderId: "783826795702",
      appId: "1:783826795702:web:4831b8394d623b1c06fa17"
    };

    /* الربط السحابي: البيانات بتتحفظ في مسار ثابت جوه Firestore شكله
       artifacts / appId / public / data / students — و appId هنا هو
       'ict-mr-walid-app'. متغيّرش appId ولا مسار المجلدات: تغييره معناه
       إن المنصة تبدأ من الصفر ومتشوفش حسابات الطلاب القديمة. */

    window.cloudStore = {
      ready: false,
      mode: 'local', // 'cloud' عند تفعيل الربط السحابي أو 'local' للحفظ التلقائي المباشر
      db: null,
      auth: null,
      user: null,
      appId: typeof __app_id !== 'undefined' ? __app_id : 'ict-mr-walid-app',
      doc,
      getDoc,
      setDoc,
      deleteDoc,
      writeBatch,
      updateDoc,
      increment,
      runTransaction,
      onSnapshot,
      collection,
      firebaseConfig: null,
      initializeApp,
      getAuth,
      createUserWithEmailAndPassword,
      signInWithEmailAndPassword,
      signOut,
      onAuthStateChanged,
      sendPasswordResetEmail
    };

    async function initCloudServices() {
      try {
        let activeConfig = null;

        if (typeof __firebase_config !== 'undefined' && __firebase_config) {
          activeConfig = JSON.parse(__firebase_config);
        } else if (CUSTOM_FIREBASE_CONFIG && CUSTOM_FIREBASE_CONFIG.apiKey && CUSTOM_FIREBASE_CONFIG.projectId) {
          activeConfig = CUSTOM_FIREBASE_CONFIG;
        }

        if (!activeConfig) {
          window.cloudStore.mode = 'local';
          if (typeof window.onCloudReady === 'function') window.onCloudReady();
          return;
        }

        const app = initializeApp(activeConfig);
        // الجلسة تفضل محفوظة بعد إعادة تحميل الصفحة والتنقل بين صفحات الموقع
        let auth;
        try { auth = initializeAuth(app, { persistence: browserLocalPersistence }); } catch (e) { auth = getAuth(app); }
        const db = getFirestore(app);

        // لا تسجيل دخول تلقائي: كل طالب والمعلم يدخل بحسابه الخاص عبر Firebase Auth
        window.cloudStore.db = db;
        window.cloudStore.auth = auth;
        window.cloudStore.firebaseConfig = activeConfig;
        window.cloudStore.ready = true;
        window.cloudStore.mode = 'cloud';

        if (typeof window.onCloudReady === 'function') {
          window.onCloudReady();
        }
      } catch (err) {
        window.cloudStore.mode = 'local';
        window.__cloudErr = String((err && err.message) || err || 'init failed').slice(0, 120);
        try { console.error('[cloud] firebase init failed: ' + window.__cloudErr); } catch (e) { }
        if (typeof window.onCloudReady === 'function') {
          window.onCloudReady();
        }
      }
    }

    initCloudServices();
