import React, { useState } from "react";
import { useNavigate } from "react-router";
import { signInWithPopup, GoogleAuthProvider, getAuth } from "firebase/auth";
import { initializeApp } from "firebase/app";
import { FaGoogle, FaArrowLeft } from "react-icons/fa";

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const getAuth_ = () => {
    const firebaseConfig = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };
    const app = initializeApp(firebaseConfig);
    return getAuth(app);
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      const auth = getAuth_();
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      navigate("/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="academic-page min-h-[calc(100vh-72px)] flex items-center justify-center">
      <div className="w-full max-w-md">
        <button
          onClick={() => navigate("/")}
          className="btn btn-ghost btn-sm gap-2 mb-6"
        >
          <FaArrowLeft />
          Back Home
        </button>

        <div className="academic-panel p-6">
          <h2 className="text-3xl font-semibold serif-headline text-center mb-6">
            Login
          </h2>

          {error && (
            <div className="alert alert-error mb-4">
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="btn btn-primary w-full gap-2"
          >
            {loading ? (
              <>
                <span className="loading loading-spinner loading-sm" />
                Logging in...
              </>
            ) : (
              <>
                <FaGoogle />
                Login with Google
              </>
            )}
          </button>

          <p className="text-center text-sm text-[var(--on-surface-variant)] mt-4">
            You will be automatically registered on first login
          </p>
        </div>
      </div>
    </div>
  );
}
