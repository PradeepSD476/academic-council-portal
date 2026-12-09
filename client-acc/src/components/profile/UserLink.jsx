import { Link, useLocation } from "react-router-dom";
import { profilePath } from "../../lib/profilePath";

// A person's name that opens their profile. Without a user id (deleted account, "Academic Office")
// it renders as plain text.
export default function UserLink({ userId, children, className = "" }) {
  const { pathname } = useLocation();
  if (!userId) return <span className={className}>{children}</span>;
  return (
    <Link
      to={profilePath(userId, pathname)}
      onClick={(event) => event.stopPropagation()}
      className={`hover:underline underline-offset-2 ${className}`}
    >
      {children}
    </Link>
  );
}
