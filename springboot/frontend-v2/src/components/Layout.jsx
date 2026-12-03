import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { clearSession, getRole, getToken } from "../services/session";
import Icon from "./Icon";

// Header, footer and page frame shared by every screen.
const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const loggedIn = Boolean(getToken());
  const home = getRole() === "ADMIN" ? "/admin" : "/dashboard";

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  const navClass = ({ isActive }) => `nav-link${isActive ? " is-active" : ""}`;

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Icon name="leaf" size={22} />
            </span>
            Farmer Connect
          </Link>
          {/* key re-renders the links after login / logout, because the session is not React state */}
          <nav className="site-nav" aria-label="Main" key={location.pathname}>
            <NavLink to="/register" className={navClass}>
              Register
            </NavLink>
            <NavLink to="/registration-status" className={navClass}>
              Check status
            </NavLink>
            {loggedIn ? (
              <>
                <NavLink to={home} className={navClass}>
                  {getRole() === "ADMIN" ? "Admin" : "Dashboard"}
                </NavLink>
                <button type="button" className="nav-link nav-button" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <NavLink to="/login" className={navClass}>
                Log in
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">Farmer Connect - farmers selling directly to buyers.</footer>
    </>
  );
};

export default Layout;
