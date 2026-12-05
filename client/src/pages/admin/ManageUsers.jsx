import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import Modal, { ConfirmDialog } from "../../components/ui/Modal";
import { ActiveBadge, Avatar, EmptyState, ErrorState, Field, PageHeader, SearchBox, SkeletonRows, Tabs } from "../../components/ui";
import { usersApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";
import { useDebounced, useDocumentTitle, useLoad } from "../../utils/hooks";

function CreateUser({ onClose, onDone }) {
  const toast = useToast();
  const [f, setF] = useState({ name: "", email: "", password: "", role: "recruiter", companyName: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async () => {
    setBusy(true);
    setErr("");
    try {
      const res = await usersApi.create(f);
      toast.success(res.message);
      onDone();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Create user" onClose={busy ? () => {} : onClose} footer={<><button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button><button className={`btn btn-primary ${busy ? "is-loading" : ""}`} onClick={submit} disabled={busy}>{busy && <span className="spinner" />}Create</button></>}>
      <div className="form-grid">
        <Field label="Full name" htmlFor="n"><input id="n" className="input" value={f.name} onChange={set("name")} /></Field>
        <Field label="Role" htmlFor="r"><select id="r" className="select" value={f.role} onChange={set("role")}><option value="recruiter">Recruiter (verified)</option><option value="applicant">Applicant</option><option value="admin">Admin</option></select></Field>
        <Field label="Email" htmlFor="e"><input id="e" type="email" className="input" value={f.email} onChange={set("email")} /></Field>
        <Field label="Temporary password" htmlFor="p" hint="Min 8 characters."><input id="p" type="password" className="input" value={f.password} onChange={set("password")} autoComplete="new-password" /></Field>
        {f.role === "recruiter" && <Field label="Company name" htmlFor="c" className="full"><input id="c" className="input" value={f.companyName} onChange={set("companyName")} /></Field>}
        {err && <div className="notice full" role="alert"><Icon name="alert-triangle" size={18} />{err}</div>}
      </div>
    </Modal>
  );
}

export default function ManageUsers() {
  useDocumentTitle("Manage users");
  const { user: me } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const dq = useDebounced(q);
  const tab = params.get("status") || params.get("role") || "all";
  const query = ["admin", "recruiter", "applicant"].includes(tab) ? { role: tab } : tab === "all" ? {} : { status: tab };
  const { loading, error, data, reload } = useLoad(() => usersApi.list({ ...query, search: dq }), [tab, dq]);
  const [create, setCreate] = useState(false);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const users = data?.users || [];

  const setTab = (v) => setParams(v === "all" ? {} : ["admin", "recruiter", "applicant"].includes(v) ? { role: v } : { status: v });
  const patch = async (u, body, msg) => {
    try {
      await usersApi.update(u._id, body);
      toast.success(msg);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await usersApi.remove(del._id);
      toast.success("User deleted.");
      setDel(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Manage users" subtitle="Create accounts, verify recruiters, activate or deactivate access." actions={<button className="btn btn-primary" onClick={() => setCreate(true)}><Icon name="user-plus" size={17} />Create user</button>} />
      <div className="toolbar"><SearchBox value={q} onChange={setQ} placeholder="Search name, email or company" />
        <Tabs value={tab} onChange={setTab} items={[{ value: "all", label: "All" }, { value: "recruiter", label: "Recruiters" }, { value: "applicant", label: "Applicants" }, { value: "admin", label: "Admins" }, { value: "unverified", label: "Unverified" }, { value: "inactive", label: "Deactivated" }]} /></div>
      {loading ? <SkeletonRows /> : error ? <ErrorState message={error} onRetry={reload} /> : users.length === 0 ? <EmptyState icon="users" title="No users found" text="Try another search or filter." /> : (
        <div className="card card-flush table-wrap">
          <table className="table">
            <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
            <tbody>
              {users.map((u) => {
                const self = u._id === me._id;
                return (
                  <tr key={u._id}>
                    <td><div className="cell-user"><Avatar name={u.name} src={u.profileImageUrl || u.companyLogoUrl} size={40} /><div><b>{u.name}{self && " (you)"}</b><small>{u.email}{u.companyName ? ` · ${u.companyName}` : ""}</small></div></div></td>
                    <td style={{ textTransform: "capitalize" }}>{u.role}{u.role === "recruiter" && <div><span className={`badge ${u.isVerified ? "badge-active" : "badge-Shortlisted"}`}>{u.isVerified ? "Verified" : "Unverified"}</span></div>}</td>
                    <td><ActiveBadge active={u.isActive} /></td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td><div className="actions">
                      {u.role === "recruiter" && <button className="btn btn-outline btn-sm" onClick={() => patch(u, { isVerified: !u.isVerified }, u.isVerified ? "Verification removed." : "Recruiter verified.")}>{u.isVerified ? "Unverify" : "Verify"}</button>}
                      {!self && <button className="btn btn-outline btn-sm" onClick={() => patch(u, { isActive: !u.isActive }, u.isActive ? "User deactivated." : "User activated.")}>{u.isActive ? "Deactivate" : "Activate"}</button>}
                      {!self && <button className="btn btn-danger-ghost btn-sm btn-icon" onClick={() => setDel(u)} aria-label={`Delete ${u.name}`}><Icon name="trash" size={16} /></button>}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {create && <CreateUser onClose={() => setCreate(false)} onDone={() => { setCreate(false); reload(); }} />}
      {del && <ConfirmDialog title={`Delete ${del.name}?`} message={`This permanently deletes the account${del.role === "recruiter" ? ", all their jobs, applications and interviews" : del.role === "applicant" ? ", their applications and interviews" : ""}. This cannot be undone.`} confirmLabel="Delete user" busy={busy} onConfirm={remove} onClose={() => setDel(null)} />}
    </>
  );
}
