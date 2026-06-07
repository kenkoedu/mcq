import { useAuth } from "~/contexts/AuthContext";
import { FaSignInAlt, FaSignOutAlt, FaUser } from "react-icons/fa";

const LoginButton = () => {
  const { userData, loading, logout } = useAuth();

  const handleLogin = () => {
    window.location.href = "/login";
  };

  const handleLogout = async () => {
    await logout();
  };

  if (loading) {
    return <button className="btn btn-ghost btn-sm loading">Loading...</button>;
  }

  if (userData) {
    return (
      <div className="dropdown dropdown-end">
        <button tabIndex={0} className="btn btn-ghost btn-circle avatar">
          <div className="w-10 rounded-full bg-secondary flex items-center justify-center text-white">
            <FaUser />
          </div>
        </button>
        <ul
          tabIndex={0}
          className="dropdown-content z-1 menu p-2 shadow-sm bg-base-100 rounded-box w-52 border border-(--outline-variant)"
        >
          <li className="menu-title">
            <span className="truncate max-w-xs">
              {userData.displayName || userData.email || "User"}
            </span>
          </li>
          <li className="menu-title">
            <span className="truncate max-w-xs">{userData.role}</span>
          </li>
          <li>
            <a onClick={handleLogout}>
              <FaSignOutAlt /> Logout
            </a>
          </li>
        </ul>
      </div>
    );
  }

  return (
    <button
      onClick={handleLogin}
      className="btn btn-outline border-primary-content text-primary-content hover:bg-base-100 hover:text-primary btn-sm gap-2"
    >
      <FaSignInAlt />
      Login
    </button>
  );
};

export default LoginButton;
