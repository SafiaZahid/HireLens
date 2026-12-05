import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Icon from "../components/ui/Icon";
import { Field } from "../components/ui";
import { AuthArt } from "./Login";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { roleHome } from "../utils/format";
import { useDocumentTitle } from "../utils/hooks";

export default function Register() {
  useDocumentTitle("Create account");
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("role") === "recruiter" ? "recruiter" : "applicant");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", companyName: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = "Enter a valid email address.";
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) er.password = "Use 8+ characters with letters and numbers.";
    if (role === "recruiter" && !form.companyName.trim()) er.companyName = "Company name is required.";
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const user = await register({ ...form, role });
      toast.success(role === "recruiter" ? "Account created. An admin will verify it before you can post jobs." : "Welcome to HireLens!");
      navigate(roleHome(user.role), { replace: true });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <AuthArt title={role === "recruiter" ? "Hire faster, ranked by fit." : "Your next role starts here."} text={role === "recruiter" ? "Post jobs, see every applicant scored against your requirements, shortlist and schedule interviews." : "Build your profile once. HireLens shows how well you fit every job and what to learn next."} />
      <main className="auth-main">
        <div className="auth-box rise">
          <h1>Create account</h1>
          <p className="muted" style={{ marginBottom: 22 }}>Already registered? <Link to="/login">Sign in</Link></p>
          <form className="stack" onSubmit={submit} noValidate>
            <div className="role-pick" role="radiogroup" aria-label="I am a">
              <button type="button" role="radio" aria-checked={role === "applicant"} className={role === "applicant" ? "on" : ""} onClick={() => setRole("applicant")}>
                <b><Icon name="user" size={18} />Job seeker</b><small>Find and apply to jobs</small>
              </button>
              <button type="button" role="radio" aria-checked={role === "recruiter"} className={role === "recruiter" ? "on" : ""} onClick={() => setRole("recruiter")}>
                <b><Icon name="building" size={18} />Recruiter</b><small>Post jobs and hire</small>
              </button>
            </div>
            <Field label="Full name" htmlFor="name" error={errors.name}><input id="name" className="input" value={form.name} onChange={set("name")} autoComplete="name" /></Field>
            {role === "recruiter" && <Field label="Company name" htmlFor="company" error={errors.companyName}><input id="company" className="input" value={form.companyName} onChange={set("companyName")} /></Field>}
            <Field label="Email" htmlFor="email" error={errors.email}><input id="email" type="email" className="input" value={form.email} onChange={set("email")} autoComplete="email" /></Field>
            <Field label="Phone (optional)" htmlFor="phone"><input id="phone" className="input" value={form.phone} onChange={set("phone")} autoComplete="tel" /></Field>
            <Field label="Password" htmlFor="password" error={errors.password} hint="At least 8 characters, with letters and numbers."><input id="password" type="password" className="input" value={form.password} onChange={set("password")} autoComplete="new-password" /></Field>
            {errors.form && <div className="notice" role="alert"><Icon name="alert-triangle" size={18} />{errors.form}</div>}
            <button className={`btn btn-primary btn-lg btn-block ${busy ? "is-loading" : ""}`} disabled={busy}>{busy && <span className="spinner" />}Create account</button>
          </form>
        </div>
      </main>
    </div>
  );
}
