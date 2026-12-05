import { useMemo, useState } from "react";
import Icon from "./ui/Icon";

export const fitTone = (score) => (score >= 80 ? "strong" : score >= 60 ? "good" : score >= 40 ? "partial" : "stretch");
export const verdictFor = (score) => (score >= 80 ? "Strong fit" : score >= 60 ? "Good fit" : score >= 40 ? "Partial fit" : "Stretch");

/** Circular score gauge used on job cards, tables and the lens panel. */
export function FitRing({ score, size = 64 }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <span className={`fit-ring fit-${fitTone(score)}`} style={{ "--size": `${size}px` }} role="img" aria-label={`${score} percent fit`}>
      <svg viewBox="0 0 48 48">
        <circle className="trk" cx="24" cy="24" r={r} fill="none" strokeWidth="5" />
        <circle className="val" cx="24" cy="24" r={r} fill="none" strokeWidth="5" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <b>{score}<small>%</small></b>
    </span>
  );
}

export function FitPill({ fit }) {
  if (!fit) return null;
  return (
    <span className="fit-pill" title={`${fit.verdict}: ${fit.matched.length}/${fit.totalSkills} skills`}>
      <Icon name="zap" size={13} /> {fit.score}% fit
    </span>
  );
}

/**
 * The FitLens panel: the score, the reasoning behind it, and a "what if" simulator.
 * Tap a missing skill to see how much your score would rise if you learned it,
 * then optionally add it to your profile.
 */
export default function FitLens({ fit, onAddSkills, canEdit = true, title = "Your FitLens", subject = "you" }) {
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);

  const sim = useMemo(() => {
    const total = fit.totalSkills || 1;
    const matched = fit.matched.length + picked.length;
    const skills = Math.round((fit.parts.skills.max * matched) / total);
    const score = Math.min(100, skills + fit.parts.location.pts + fit.parts.readiness.pts);
    return { score, skills, gain: score - fit.score };
  }, [fit, picked]);

  const toggle = (m) => setPicked((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));
  const add = async () => {
    setBusy(true);
    try {
      await onAddSkills(picked);
      setPicked([]);
    } finally {
      setBusy(false);
    }
  };

  const parts = [
    { key: "skills", label: "Skills", ...fit.parts.skills, pts: sim.skills },
    { key: "location", label: "Location", ...fit.parts.location },
    { key: "readiness", label: "Readiness", ...fit.parts.readiness },
  ];

  return (
    <section className="lens" aria-label="FitLens match analysis">
      <div className="lens-head">
        <FitRing score={sim.score} size={84} />
        <div>
          <div className="lens-eyebrow"><Icon name="sparkles" size={14} /> {title}</div>
          <h3>{verdictFor(sim.score)}</h3>
          <p className="muted" style={{ fontSize: 13.5 }}>
            {fit.matched.length} of {fit.totalSkills} required skills matched
            {picked.length > 0 && sim.gain > 0 && <> · <span className="gain">+{sim.gain} if you add {picked.length} skill{picked.length > 1 ? "s" : ""}</span></>}
          </p>
        </div>
      </div>

      <div className="lens-bars">
        {parts.map((p) => (
          <div className="lens-bar" key={p.key}>
            <span>{p.label}</span>
            <span className="track"><span className="fill" style={{ width: `${(p.pts / p.max) * 100}%` }} /></span>
            <span>{p.pts}/{p.max}</span>
          </div>
        ))}
      </div>

      {fit.matched.length > 0 && (
        <>
          <div className="lens-title">Matched</div>
          <div className="chips">{fit.matched.map((m) => <span key={m} className="chip chip-good"><Icon name="check" size={13} />{m}</span>)}</div>
        </>
      )}
      {fit.missing.length > 0 && (
        <>
          <div className="lens-title">{canEdit ? "Missing - tap to simulate learning it" : `Not found in ${subject}'s profile`}</div>
          <div className="chips">
            {fit.missing.map((m) =>
              canEdit ? (
                <button type="button" key={m} className={`chip chip-miss chip-btn ${picked.includes(m) ? "on" : ""}`} onClick={() => toggle(m)} aria-pressed={picked.includes(m)}>
                  <Icon name={picked.includes(m) ? "check" : "plus"} size={13} />{m}
                </button>
              ) : (
                <span key={m} className="chip chip-miss">{m}</span>
              )
            )}
          </div>
        </>
      )}
      {canEdit && picked.length > 0 && onAddSkills && (
        <div className="row-wrap" style={{ marginTop: 16, position: "relative", zIndex: 1 }}>
          <button className={`btn btn-spark btn-sm ${busy ? "is-loading" : ""}`} onClick={add} disabled={busy}>
            {busy && <span className="spinner" />}I already have these - add to profile
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setPicked([])}>Reset</button>
        </div>
      )}
      {fit.missing.length === 0 && fit.totalSkills > 0 && (
        <p className="gain" style={{ marginTop: 14, position: "relative", zIndex: 1 }}>You cover every required skill. 🎯</p>
      )}
    </section>
  );
}
