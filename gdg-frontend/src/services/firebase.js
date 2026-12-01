import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY ?? "").trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "").trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "").trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "").trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "").trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID ?? "").trim(),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
);

let authInstance = null;
if (isFirebaseConfigured) {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

function mapFirebaseAuthError(error) {
  const code = error?.code ?? "";
  if (code === "auth/popup-closed-by-user") {
    return new Error("Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.");
  }
  if (code === "auth/popup-blocked") {
    return new Error("브라우저에서 로그인 팝업이 차단되었습니다. 팝업 차단을 해제해 주세요.");
  }
  if (code === "auth/unauthorized-domain") {
    return new Error("현재 도메인이 Firebase 인증 허용 도메인에 등록되지 않았습니다.");
  }
  if (code === "auth/network-request-failed") {
    return new Error("네트워크 연결을 확인한 뒤 다시 시도해 주세요.");
  }
  if (error instanceof Error) {
    return error;
  }
  return new Error("Google 로그인에 실패했습니다.");
}

export async function signInWithGoogle() {
  if (!isFirebaseConfigured || !authInstance) {
    throw new Error(".env 파일에 Firebase 웹 설정(VITE_FIREBASE_API_KEY 등)을 입력해 주세요.");
  }

  try {
    const credential = await signInWithPopup(authInstance, googleProvider);
    const idToken = await credential.user.getIdToken();
    return { user: credential.user, idToken };
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
}

export async function getCurrentIdToken(forceRefresh = false) {
  if (!authInstance?.currentUser) {
    return null;
  }
  return authInstance.currentUser.getIdToken(forceRefresh);
}

export function subscribeAuthState(callback) {
  if (!isFirebaseConfigured || !authInstance) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(authInstance, callback);
}

export async function signOutFirebase() {
  if (!authInstance) {
    return;
  }
  await signOut(authInstance);
}
