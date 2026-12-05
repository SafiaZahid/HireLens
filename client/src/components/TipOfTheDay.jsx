import { useState } from "react";
import Icon from "./ui/Icon";
import { tipForDay } from "../data/tips";

/** Daily interview tip. "Today" is fixed by the date; the arrows let you browse other days' tips. */
export default function TipOfTheDay({ compact = false }) {
  const [offset, setOffset] = useState(0);
  const tip = tipForDay(offset);
  const label = offset === 0 ? "Interview tip of the day" : offset < 0 ? `${-offset} day${offset === -1 ? "" : "s"} ago` : `In ${offset} day${offset === 1 ? "" : "s"}`;
  return (
    <section className={`tip ${compact ? "tip-compact" : ""}`} aria-label="Interview tip of the day">
      <div className="tip-top">
        <span className="lens-eyebrow"><Icon name="zap" size={14} /> {label}</span>
        <span className="chip chip-plain">{tip.cat}</span>
      </div>
      <h3>{tip.title}</h3>
      <p>{tip.text}</p>
      <div className="tip-foot">
        <span className="faint" style={{ fontSize: 12.5 }}>Tip {tip.index} of {tip.total}</span>
        <span className="row-wrap" style={{ gap: 6 }}>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setOffset(offset - 1)} aria-label="Previous tip"><Icon name="chevron-left" size={17} /></button>
          {offset !== 0 && <button className="btn btn-ghost btn-sm" onClick={() => setOffset(0)}>Today</button>}
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => setOffset(offset + 1)} aria-label="Next tip"><Icon name="chevron-right" size={17} /></button>
        </span>
      </div>
    </section>
  );
}
