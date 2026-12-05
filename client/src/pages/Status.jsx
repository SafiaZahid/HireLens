import { Link } from "react-router-dom";
import { EmptyState } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { roleHome } from "../utils/format";
import { useDocumentTitle } from "../utils/hooks";

export function Unauthorized() {
  const { user } = useAuth();
  useDocumentTitle("Access denied");
  return (
    <div className="container" style={{ padding: "80px 0" }}>
      <EmptyState icon="shield" title="Access denied" text="Your account doesn't have permission to open that page." action={<Link className="btn btn-primary" to={user ? roleHome(user.role) : "/login"}>{user ? "Back to my dashboard" : "Sign in"}</Link>} />
    </div>
  );
}

export function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <div className="container" style={{ padding: "80px 0" }}>
      <EmptyState icon="search" title="Page not found" text="The page you are looking for doesn't exist or was moved." action={<Link className="btn btn-primary" to="/">Go home</Link>} />
    </div>
  );
}
