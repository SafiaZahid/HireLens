import { useEffect, useMemo, useState } from "react";
import Icon from "../../components/ui/Icon";
import TagInput from "../../components/ui/TagInput";
import { Field, PageHeader } from "../../components/ui";
import { jobsApi, usersApi } from "../../api/endpoints";
import { storageMode, uploadFile } from "../../api/upload";
import { buildResumePdf } from "../../utils/resumePdf";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

const blankExp = () => ({ role: "", company: "", start: "", end: "", bullets: [] });
const blankEdu = () => ({ degree: "", school: "", start: "", end: "", note: "" });
const blankPro = () => ({ name: "", tech: "", desc: "" });

const initial = (u) => ({
  name: u.name || "", headline: u.headline || "", email: u.email || "", phone: u.phone || "", location: u.location || "", links: "", summary: "",
  skills: u.skills || [], experience: [blankExp()], education: [blankEdu()], projects: [],
  ...(u.resumeDraft || {}),
});

export default function ResumeBuilder() {
  useDocumentTitle("Resume builder");
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [d, setD] = useState(() => initial(user));
  const [busy, setBusy] = useState("");
  const [jobId, setJobId] = useState("");
  const [mode, setMode] = useState(null);
  const jobs = useLoad(() => jobsApi.list({ limit: 50, sort: "newest" }), []);
  useEffect(() => { storageMode().then(setMode); }, []);

  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const upd = (key, i, patch) => setD({ ...d, [key]: d[key].map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const add = (key, blank) => setD({ ...d, [key]: [...d[key], blank()] });
  const del = (key, i) => setD({ ...d, [key]: d[key].filter((_, j) => j !== i) });

  // Keyword coverage against a chosen job (a simple ATS-style check).
  const job = (jobs.data?.jobs || []).find((j) => j._id === jobId);
  const coverage = useMemo(() => {
    if (!job) return null;
    const hay = JSON.stringify(d).toLowerCase();
    const found = job.skills.filter((s) => hay.includes(s.toLowerCase()));
    return { found, missing: job.skills.filter((s) => !found.includes(s)) };
  }, [job, d]);

  const fileName = `${(d.name || "resume").replace(/[^\w]+/g, "_")}_Resume.pdf`;
  const run = async (kind, fn) => {
    setBusy(kind);
    try { await fn(); } catch (e) { toast.error(e.message || "Something went wrong."); } finally { setBusy(""); }
  };
  const saveDraft = () => run("draft", async () => {
    const res = await usersApi.updateMe({ resumeDraft: d });
    setUser(res.user);
    toast.success("Draft saved.");
  });
  const downloadPdf = () => run("pdf", async () => {
    const blob = await buildResumePdf(d);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  // Generate -> upload through the normal authenticated ImageKit flow -> save as the profile resume.
  const saveAsResume = () => run("save", async () => {
    if (!d.name.trim()) throw new Error("Add your name first.");
    const blob = await buildResumePdf(d);
    const file = new File([blob], fileName, { type: "application/pdf" });
    const up = await uploadFile({ file, kind: "resume", userId: user._id });
    const res = await usersApi.updateMe({ resumeFileId: up.fileId, resumeDraft: d });
    setUser(res.user);
    toast.success("Resume generated, uploaded and set as your profile resume.");
  });

  const exp = d.experience.filter((e) => e.role || e.company);
  const edu = d.education.filter((e) => e.degree || e.school);
  const pro = d.projects.filter((p) => p.name);
  const range = (a, b) => [a, b].filter(Boolean).join(" - ");

  return (
    <>
      <PageHeader title="Resume builder" subtitle="Fill in the form, check the live preview, then save it as your resume. It is uploaded to ImageKit and used for your applications."
        actions={<>
          <button className={`btn btn-outline ${busy === "draft" ? "is-loading" : ""}`} onClick={saveDraft} disabled={!!busy}><Icon name="save" size={16} />Save draft</button>
          <button className={`btn btn-outline ${busy === "pdf" ? "is-loading" : ""}`} onClick={downloadPdf} disabled={!!busy}><Icon name="download" size={16} />Download PDF</button>
          <button className={`btn btn-primary ${busy === "save" ? "is-loading" : ""}`} onClick={saveAsResume} disabled={!!busy}>{busy === "save" && <span className="spinner" />}<Icon name="upload" size={16} />Save as my resume</button>
        </>} />
      {mode === "local" && <div className="notice"><Icon name="alert-triangle" size={20} /><div>ImageKit keys are not set on the server, so files go to local dev storage. Add the IMAGEKIT_* variables to <b>server/.env</b> and restart.</div></div>}
      {user.resumeUrl && <div className="notice info"><Icon name="file-text" size={20} /><div className="grow">Current resume: <b>{user.resumeName || "uploaded file"}</b></div><a className="btn btn-sm btn-outline" href={user.resumeUrl} target="_blank" rel="noreferrer">View</a></div>}

      <div className="builder">
        <div className="stack">
          <section className="card stack">
            <h3>Personal details</h3>
            <div className="form-grid">
              <Field label="Full name" htmlFor="rn"><input id="rn" className="input" value={d.name} onChange={set("name")} /></Field>
              <Field label="Headline" htmlFor="rh"><input id="rh" className="input" value={d.headline} onChange={set("headline")} placeholder="MERN stack developer" /></Field>
              <Field label="Email" htmlFor="re"><input id="re" className="input" value={d.email} onChange={set("email")} /></Field>
              <Field label="Phone" htmlFor="rp"><input id="rp" className="input" value={d.phone} onChange={set("phone")} /></Field>
              <Field label="Location" htmlFor="rl"><input id="rl" className="input" value={d.location} onChange={set("location")} /></Field>
              <Field label="Links" htmlFor="rk"><input id="rk" className="input" value={d.links} onChange={set("links")} placeholder="github.com/you | linkedin.com/in/you" /></Field>
              <Field label="Summary" htmlFor="rs" className="full" hint={`${d.summary.length}/900. 2 to 3 lines about your strengths.`}><textarea id="rs" className="textarea" style={{ minHeight: 90 }} maxLength={900} value={d.summary} onChange={set("summary")} /></Field>
              <Field label="Skills" className="full"><TagInput value={d.skills} onChange={(skills) => setD({ ...d, skills })} placeholder="React, Node.js..." max={40} /></Field>
            </div>
          </section>

          <section className="card stack">
            <div className="section-title" style={{ margin: 0 }}><h3>Experience</h3><button className="btn btn-outline btn-sm" onClick={() => add("experience", blankExp)} disabled={d.experience.length >= 8}><Icon name="plus" size={15} />Add</button></div>
            {d.experience.map((e, i) => (
              <div key={i} className="repeat">
                <div className="form-grid">
                  <Field label="Role"><input className="input" value={e.role} onChange={(ev) => upd("experience", i, { role: ev.target.value })} /></Field>
                  <Field label="Company"><input className="input" value={e.company} onChange={(ev) => upd("experience", i, { company: ev.target.value })} /></Field>
                  <Field label="Start"><input className="input" placeholder="Jan 2024" value={e.start} onChange={(ev) => upd("experience", i, { start: ev.target.value })} /></Field>
                  <Field label="End"><input className="input" placeholder="Present" value={e.end} onChange={(ev) => upd("experience", i, { end: ev.target.value })} /></Field>
                  <Field label="Achievements (Enter after each)" className="full" hint="Start with a verb and add a result, e.g. Cut page load from 4s to 1.2s."><TagInput value={e.bullets} onChange={(bullets) => upd("experience", i, { bullets })} placeholder="Built..." max={8} /></Field>
                </div>
                <button className="btn btn-danger-ghost btn-sm" onClick={() => del("experience", i)}><Icon name="trash" size={14} />Remove</button>
              </div>
            ))}
          </section>

          <section className="card stack">
            <div className="section-title" style={{ margin: 0 }}><h3>Education</h3><button className="btn btn-outline btn-sm" onClick={() => add("education", blankEdu)} disabled={d.education.length >= 5}><Icon name="plus" size={15} />Add</button></div>
            {d.education.map((e, i) => (
              <div key={i} className="repeat">
                <div className="form-grid">
                  <Field label="Degree"><input className="input" value={e.degree} onChange={(ev) => upd("education", i, { degree: ev.target.value })} /></Field>
                  <Field label="School"><input className="input" value={e.school} onChange={(ev) => upd("education", i, { school: ev.target.value })} /></Field>
                  <Field label="Start"><input className="input" value={e.start} onChange={(ev) => upd("education", i, { start: ev.target.value })} /></Field>
                  <Field label="End"><input className="input" value={e.end} onChange={(ev) => upd("education", i, { end: ev.target.value })} /></Field>
                </div>
                <button className="btn btn-danger-ghost btn-sm" onClick={() => del("education", i)}><Icon name="trash" size={14} />Remove</button>
              </div>
            ))}
          </section>

          <section className="card stack">
            <div className="section-title" style={{ margin: 0 }}><h3>Projects</h3><button className="btn btn-outline btn-sm" onClick={() => add("projects", blankPro)} disabled={d.projects.length >= 5}><Icon name="plus" size={15} />Add</button></div>
            {d.projects.length === 0 && <p className="muted">Optional. Add 1 to 3 projects that show your skills.</p>}
            {d.projects.map((p, i) => (
              <div key={i} className="repeat">
                <div className="form-grid">
                  <Field label="Project name"><input className="input" value={p.name} onChange={(ev) => upd("projects", i, { name: ev.target.value })} /></Field>
                  <Field label="Tech used"><input className="input" value={p.tech} onChange={(ev) => upd("projects", i, { tech: ev.target.value })} /></Field>
                  <Field label="Description" className="full"><textarea className="textarea" style={{ minHeight: 70 }} maxLength={400} value={p.desc} onChange={(ev) => upd("projects", i, { desc: ev.target.value })} /></Field>
                </div>
                <button className="btn btn-danger-ghost btn-sm" onClick={() => del("projects", i)}><Icon name="trash" size={14} />Remove</button>
              </div>
            ))}
          </section>
        </div>

        <aside className="builder-side">
          <div className="lens" style={{ marginBottom: 16 }}>
            <div className="lens-eyebrow"><Icon name="target" size={14} /> Tailor to a job</div>
            <select className="select" style={{ margin: "10px 0", position: "relative", zIndex: 1 }} value={jobId} onChange={(e) => setJobId(e.target.value)} aria-label="Choose a job to check keywords">
              <option value="">Choose a job to check keywords...</option>
              {(jobs.data?.jobs || []).map((j) => <option key={j._id} value={j._id}>{j.title} - {j.recruiter?.companyName}</option>)}
            </select>
            {coverage ? (
              <>
                <p className="muted" style={{ fontSize: 13.5, position: "relative", zIndex: 1 }}>{coverage.found.length} of {job.skills.length} job skills appear in your resume.</p>
                <div className="chips" style={{ marginTop: 8 }}>
                  {coverage.found.map((s) => <span key={s} className="chip chip-good"><Icon name="check" size={12} />{s}</span>)}
                  {coverage.missing.map((s) => <span key={s} className="chip chip-miss">{s}</span>)}
                </div>
              </>
            ) : <p className="muted" style={{ fontSize: 13.5, position: "relative", zIndex: 1 }}>Pick a role to see which of its required skills your resume already mentions.</p>}
          </div>

          <div className="paper" aria-label="Resume preview">
            <h1>{d.name || "Your Name"}</h1>
            {d.headline && <div className="ph">{d.headline}</div>}
            <div className="pc">{[d.email, d.phone, d.location, d.links].filter(Boolean).join("  |  ")}</div>
            {d.summary && <><h2>Summary</h2><p>{d.summary}</p></>}
            {d.skills.length > 0 && <><h2>Skills</h2><p>{d.skills.join("  •  ")}</p></>}
            {exp.length > 0 && <><h2>Experience</h2>{exp.map((e, i) => <div key={i} className="pe"><div className="pr"><b>{[e.role, e.company].filter(Boolean).join(" - ")}</b><span>{range(e.start, e.end)}</span></div><ul>{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul></div>)}</>}
            {pro.length > 0 && <><h2>Projects</h2>{pro.map((p, i) => <div key={i} className="pe"><div className="pr"><b>{p.name}</b><span>{p.tech}</span></div>{p.desc && <p>{p.desc}</p>}</div>)}</>}
            {edu.length > 0 && <><h2>Education</h2>{edu.map((e, i) => <div key={i} className="pe"><div className="pr"><b>{[e.degree, e.school].filter(Boolean).join(" - ")}</b><span>{range(e.start, e.end)}</span></div></div>)}</>}
          </div>
        </aside>
      </div>
    </>
  );
}
