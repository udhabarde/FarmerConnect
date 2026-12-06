import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearSession, getRole, getUserId } from "../services/session";
import Icon from "./Icon";

const ROLE_LABELS = { FARMER: "Farmer", USER: "Buyer", DELIVERY: "Delivery partner" };

// Side menu + content area for logged-in (non-admin) users.
const DashboardLayout = () => {
  const navigate = useNavigate();
  const role = getRole();

  const links = [
    { to: "/dashboard", label: "Overview", icon: "grid", end: true },
    ...(role === "FARMER" ? [{ to: "/dashboard/products", label: "My products", icon: "box" }] : []),
    ...(role === "USER"
      ? [
          { to: "/dashboard/browse", label: "Browse products", icon: "leaf" },
          { to: "/dashboard/cart", label: "My cart", icon: "cart" },
          { to: "/dashboard/orders", label: "My orders", icon: "receipt" },
        ]
      : []),
    ...(role === "FARMER" ? [{ to: "/dashboard/orders", label: "Orders received", icon: "receipt" }] : []),
    { to: "/dashboard/profile", label: "My profile", icon: "user" },
    { to: "/dashboard/password", label: "Change password", icon: "key" },
  ];

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  return (
    <div className="dash">
      <aside className="dash-side">
        <div className="dash-who">
          <span className="dash-who-name">{ROLE_LABELS[role] || "Account"}</span>
          <span className="dash-who-id">ID {getUserId()}</span>
        </div>
        <nav className="dash-nav" aria-label="Dashboard">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `dash-link${isActive ? " is-active" : ""}`}
            >
              <Icon name={link.icon} />
              {link.label}
            </NavLink>
          ))}
          <button type="button" className="dash-link dash-logout" onClick={handleLogout}>
            <Icon name="logout" />
            Log out
          </button>
        </nav>
      </aside>
      <section className="dash-main">
        <Outlet />
      </section>
    </div>
  );
};

export default DashboardLayout;
