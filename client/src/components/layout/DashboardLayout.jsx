import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import Icon from "../ui/Icon";
import { Avatar, Logo, ThemeToggle } from "../ui";
import NotificationsBell from "./NotificationsBell";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { cap } from "../../utils/format";

const NAV = {
  applicant: [
    { to: "/applicant", label: "Dashboard", icon: "grid", end: true },
    { to: "/applicant/jobs", label: "Browse Jobs", icon: "search" },
    { to: "/applicant/saved", label: "Saved Jobs", icon: "bookmark" },
    { to: "/applicant/applications", label: "My Applications", icon: "clipboard" },
    { to: "/applicant/interviews", label: "My Interviews", icon: "calendar" },
    { to: "/applicant/profile", label: "Profile & Resume", icon: "user" },
    { to: "/applicant/resume-builder", label: "Resume Builder", icon: "edit" },
    { to: "/blog", label: "Blog & tips", icon: "file-text" },
  ],
  recruiter: [
    { to: "/recruiter", label: "Dashboard", icon: "grid", end: true },
    { to: "/recruiter/company", label: "Company Profile", icon: "building" },
    { to: "/recruiter/jobs/new", label: "Post a Job", icon: "plus" },
    { to: "/recruiter/jobs", label: "My Jobs", icon: "briefcase", end: true },
    { to: "/recruiter/applicants", label: "Applicants", icon: "users" },
    { to: "/recruiter/interviews", label: "Interviews", icon: "calendar" },
  ],
  admin: [
    { to: "/admin", label: "Overview", icon: "grid", end: true },
    { to: "/admin/users", label: "Manage Users", icon: "users" },
    { to: "/admin/jobs", label: "Manage Jobs", icon: "briefcase" },
    { to: "/admin/activity", label: "Applications & Interviews", icon: "layers" },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [location.pathname]);

  const doLogout = () => {
    logout();
    toast.success("You have been signed out.");
    navigate("/", { replace: true });
  };

  return (
    <div className="shell">
      {open && <div className="side-scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "is-open" : ""}`} aria-label="Main navigation">
        <div className="side-top">
          <Logo to="/" light />
          <button className="btn btn-ghost btn-icon side-close" onClick={() => setOpen(false)} aria-label="Close menu"><Icon name="x" size={20} /></button>
        </div>
        <div className="side-role">{cap(user.role)} workspace</div>
        <nav className="side-nav">
          {NAV[user.role].map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>
              <Icon name={item.icon} size={19} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="side-user">
            <Avatar name={user.name} src={user.profileImageUrl} size={40} />
            <div style={{ minWidth: 0 }}>
              <div className="nm">{user.name}</div>
              <div className="rl">{user.role}</div>
            </div>
          </div>
          <button className="btn side-logout" onClick={doLogout}><Icon name="log-out" size={18} />Sign out</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="btn btn-ghost btn-icon menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" size={22} /></button>
          <div className="greet grow">Welcome back, <b>{user.name.split(" ")[0]}</b></div>
          <ThemeToggle />
          {user.role !== "admin" && <NotificationsBell />}
        </header>
        <main className="content page-enter" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
