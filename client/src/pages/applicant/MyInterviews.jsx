import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/ui/Icon";
import { EmptyState, ErrorState, PageHeader, SkeletonRows, StatusBadge, Tabs } from "../../components/ui";
import { interviewsApi } from "../../api/endpoints";
import { formatDateTime } from "../../utils/format";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

const MODE_ICON = { Online: "video", "In-Person": "map-pin", Phone: "phone" };

export default function MyInterviews() {
  useDocumentTitle("My interviews");
  const { loading, error, data, reload } = useLoad(() => interviewsApi.list(), []);
  const [tab, setTab] = useState("upcoming");
  const all = data?.interviews || [];
  const now = Date.now();
  const upcoming = all.filter((i) => i.status === "Scheduled" && new Date(i.scheduledDate) >= now);
  const past = all.filter((i) => !(i.status === "Scheduled" && new Date(i.scheduledDate) >= now)).reverse();
  const shown = tab === "upcoming" ? upcoming : past;

  return (
    <>
      <PageHeader title="My interviews" subtitle="Everything you need for each interview, in one place."
        actions={<Tabs value={tab} onChange={setTab} items={[{ value: "upcoming", label: "Upcoming", count: upcoming.length }, { value: "past", label: "Past & cancelled", count: past.length }]} />} />
      {loading ? <SkeletonRows n={3} h={130} /> : error ? <ErrorState message={error} onRetry={reload} /> : shown.length === 0 ? (
        <EmptyState icon="calendar" title={tab === "upcoming" ? "No upcoming interviews" : "No past interviews"} text="When a recruiter schedules an interview, it will appear here and you'll get a notification." action={<Link className="btn btn-primary" to="/applicant/applications">View my applications</Link>} />
      ) : (
        <div className="stack">
          {shown.map((i) => (
            <article key={i._id} className="card rise row" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
              <span className="stat-ic tone-spark"><Icon name={MODE_ICON[i.mode]} size={22} /></span>
              <div className="grow">
                <h3>{i.job?.title}</h3>
                <p className="muted">{i.recruiter?.companyName || i.recruiter?.name}</p>
                <dl className="kv" style={{ marginTop: 12 }}>
                  <dt>When</dt><dd><b>{formatDateTime(i.scheduledDate)}</b></dd>
                  <dt>Mode</dt><dd>{i.mode}</dd>
                  <dt>{i.mode === "Online" ? "Meeting link" : i.mode === "In-Person" ? "Location" : "Contact"}</dt>
                  <dd>{i.meetingLinkOrLocation ? (i.mode === "Online" ? <a href={i.meetingLinkOrLocation} target="_blank" rel="noreferrer">{i.meetingLinkOrLocation}</a> : i.meetingLinkOrLocation) : "The recruiter will call you on your registered number."}</dd>
                  {i.notes && (<><dt>Notes</dt><dd>{i.notes}</dd></>)}
                </dl>
              </div>
              <div className="stack" style={{ alignItems: "flex-end", gap: 10 }}>
                <StatusBadge status={i.status} />
                {i.status === "Scheduled" && i.mode === "Online" && i.meetingLinkOrLocation && <a className="btn btn-primary btn-sm" href={i.meetingLinkOrLocation} target="_blank" rel="noreferrer">Join meeting</a>}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
