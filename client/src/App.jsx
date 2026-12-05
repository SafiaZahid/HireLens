import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import { PublicFooter, PublicNav } from "./components/layout/PublicChrome";

import Landing from "./pages/Landing";
import JobBoard from "./pages/JobBoard";
import JobDetails from "./pages/JobDetails";
import { BlogList, BlogPost } from "./pages/Blog";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { NotFound, Unauthorized } from "./pages/Status";

import AdminOverview from "./pages/admin/AdminOverview";
import ManageUsers from "./pages/admin/ManageUsers";
import ManageJobs from "./pages/admin/ManageJobs";
import AdminActivity from "./pages/admin/AdminActivity";

import RecruiterOverview from "./pages/recruiter/RecruiterOverview";
import CompanyProfile from "./pages/recruiter/CompanyProfile";
import JobForm from "./pages/recruiter/JobForm";
import MyJobs from "./pages/recruiter/MyJobs";
import Applicants from "./pages/recruiter/Applicants";
import RecruiterInterviews from "./pages/recruiter/RecruiterInterviews";

import ApplicantOverview from "./pages/applicant/ApplicantOverview";
import Profile from "./pages/applicant/Profile";
import ResumeBuilder from "./pages/applicant/ResumeBuilder";
import SavedJobs from "./pages/applicant/SavedJobs";
import MyApplications from "./pages/applicant/MyApplications";
import MyInterviews from "./pages/applicant/MyInterviews";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    else setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" }), 60);
  }, [pathname, hash]);
  return null;
}

const PublicLayout = () => (
  <>
    <PublicNav />
    <Outlet />
    <PublicFooter />
  </>
);

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/jobs" element={<JobBoard />} />
          <Route path="/jobs/:id" element={<JobDetails />} />
          <Route path="/blog" element={<BlogList />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute roles={["applicant"]} />}>
          <Route path="/applicant" element={<DashboardLayout />}>
            <Route index element={<ApplicantOverview />} />
            <Route path="jobs" element={<JobBoard embedded />} />
            <Route path="jobs/:id" element={<JobDetails embedded />} />
            <Route path="saved" element={<SavedJobs />} />
            <Route path="applications" element={<MyApplications />} />
            <Route path="interviews" element={<MyInterviews />} />
            <Route path="profile" element={<Profile />} />
            <Route path="resume-builder" element={<ResumeBuilder />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["recruiter"]} />}>
          <Route path="/recruiter" element={<DashboardLayout />}>
            <Route index element={<RecruiterOverview />} />
            <Route path="company" element={<CompanyProfile />} />
            <Route path="jobs" element={<MyJobs />} />
            <Route path="jobs/new" element={<JobForm />} />
            <Route path="jobs/:id/edit" element={<JobForm />} />
            <Route path="applicants" element={<Applicants />} />
            <Route path="interviews" element={<RecruiterInterviews />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route path="/admin" element={<DashboardLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<ManageUsers />} />
            <Route path="jobs" element={<ManageJobs />} />
            <Route path="activity" element={<AdminActivity />} />
          </Route>
        </Route>

        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
