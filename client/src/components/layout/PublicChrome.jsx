import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Icon from "../ui/Icon";
import { Logo, ThemeToggle } from "../ui";
import { useAuth } from "../../context/AuthContext";
import { roleHome } from "../../utils/format";

export function PublicNav() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className={`site-nav ${open ? "open" : ""}`}>
      <div className="container inner">
        <Logo to="/" />
        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/jobs">Find jobs</NavLink>
          <NavLink to="/blog">Blog &amp; tips</NavLink>
          <a href="/#how">How it works</a>
          <a href="/#fitlens">FitLens</a>
        </nav>
        <div className="nav-actions">
          <ThemeToggle />
          {user ? (
            <Link to={roleHome(user.role)} className="btn btn-primary">Dashboard <Icon name="arrow-right" size={16} /></Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">Sign in</Link>
              <Link to="/register" className="btn btn-primary">Get started</Link>
            </>
          )}
        </div>
        <button className="btn btn-ghost btn-icon nav-burger" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
          <Icon name={open ? "x" : "menu"} size={22} />
        </button>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo to="/" light />
            <p style={{ marginTop: 16, maxWidth: 320 }}>The job portal that shows you exactly how well you fit every role, and why. Built for applicants, recruiters and admins.</p>
          </div>
          <div><h4>Applicants</h4><Link to="/jobs">Browse jobs</Link><Link to="/register">Create profile</Link><Link to="/login">Track applications</Link><Link to="/blog">Interview tips</Link></div>
          <div><h4>Recruiters</h4><Link to="/register?role=recruiter">Post a job</Link><Link to="/login">Review candidates</Link><Link to="/login">Schedule interviews</Link></div>
          <div><h4>HireLens</h4><a href="/#fitlens">FitLens score</a><a href="/#how">How it works</a><Link to="/login">Admin</Link></div>
        </div>
        <div className="legal"><span>© {new Date().getFullYear()} HireLens. Hackathon build.</span><span>MERN · JWT · bcrypt · ImageKit</span></div>
      </div>
    </footer>
  );
}
