import { useState } from "react";
import { useNavigate } from "react-router";
import { FaGoogle, FaArrowLeft } from "react-icons/fa";
import { supabase } from "~/supabaseClient";

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) {
        throw error;
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to login with Google",
      );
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

          <p className="text-center text-sm text-(--on-surface-variant) mt-4">
            You will be redirected to Google and then back to this app
          </p>
        </div>
      </div>
    </div>
  );
}
