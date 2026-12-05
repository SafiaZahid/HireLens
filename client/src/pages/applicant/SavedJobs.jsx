import { Link } from "react-router-dom";
import JobCard from "../../components/JobCard";
import { EmptyState, ErrorState, PageHeader, SkeletonRows } from "../../components/ui";
import { usersApi } from "../../api/endpoints";
import { useToast } from "../../context/ToastContext";
import { useDocumentTitle, useLoad } from "../../utils/hooks";

export default function SavedJobs() {
  useDocumentTitle("Saved jobs");
  const toast = useToast();
  const { loading, error, data, reload, setData } = useLoad(() => usersApi.saved(), []);
  const unsave = async (job) => {
    try {
      await usersApi.unsave(job._id);
      setData({ ...data, jobs: data.jobs.filter((j) => j._id !== job._id) });
      toast.success("Removed from saved jobs.");
    } catch (e) {
      toast.error(e.message);
    }
  };
  return (
    <>
      <PageHeader title="Saved jobs" subtitle="Roles you bookmarked to come back to." />
      {loading ? <SkeletonRows n={3} h={160} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.jobs.length === 0 ? (
        <EmptyState icon="bookmark" title="Nothing saved yet" text="Tap the bookmark on any job to keep it here." action={<Link className="btn btn-primary" to="/applicant/jobs">Browse jobs</Link>} />
      ) : (
        <div className="job-grid">{data.jobs.map((j) => <JobCard key={j._id} job={{ ...j, saved: true, isOpen: j.status === "Open" }} linkBase="/applicant/jobs" onToggleSave={unsave} />)}</div>
      )}
    </>
  );
}
