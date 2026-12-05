import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Field, Logo } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { roleHome } from "../utils/format";
import { useDocumentTitle } from "../utils/hooks";

const DEMO = [
  { label: "Admin", icon: "shield", email: "admin@hirelens.com", password: "Admin@12345" },
  { label: "Recruiter", icon: "building", email: "hr@nexabyte.com", password: "Password@123" },
  { label: "Applicant", icon: "user", email: "ali@example.com", password: "Password@123" },
];

export function AuthArt({ title, text }) {
  return (
    <aside className="auth-art">
      <Logo to="/" light />
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="row-wrap" style={{ position: "relative", zIndex: 1, color: "#b9c9ec", fontSize: 14 }}>
        <Icon name="shield" size={18} /> JWT sessions · bcrypt passwords · role-based access
      </div>
    </aside>
  );
}

export default function Login() {
  useDocumentTitle("Sign in");
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e, creds = form) => {
    e?.preventDefault();
    setError("");
    if (!creds.email || !creds.password) return setError("Enter your email and password.");
    setBusy(true);
    try {
      const user = await login(creds.email, creds.password);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      const from = location.state?.from;
      navigate(from && from.startsWith(roleHome(user.role)) ? from : roleHome(user.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <AuthArt title="See your fit before you apply." text="Sign in to track applications, review candidates and manage the whole hiring pipeline in one place." />
      <main className="auth-main">
        <div className="auth-box rise">
          <h1>Sign in</h1>
          <p className="muted" style={{ marginBottom: 24 }}>New here? <Link to="/register">Create an account</Link></p>
          <form className="stack" onSubmit={submit} noValidate>
            <Field label="Email" htmlFor="email">
              <div className="input-icon"><Icon name="mail" size={18} /><input id="email" className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></div>
            </Field>
            <Field label="Password" htmlFor="password" error={error}>
              <div className="input-icon"><Icon name="lock" size={18} /><input id="password" className="input" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" /></div>
            </Field>
            <button className={`btn btn-primary btn-lg btn-block ${busy ? "is-loading" : ""}`} disabled={busy}>{busy && <span className="spinner" />}Sign in</button>
          </form>
          <div className="demo-creds">
            <b>Try a demo account (one click)</b>
            <div className="demo-btns">
              {DEMO.map((d) => (
                <button key={d.label} type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => { setForm(d); submit(null, d); }}>
                  <Icon name={d.icon} size={15} />{d.label}
                </button>
              ))}
            </div>
            <span className="hint">Needs the sample data (SEED_SAMPLE_DATA=true on the server).</span>
          </div>
        </div>
      </main>
    </div>
  );
}
