import { useEffect } from "react";
import { useLocation } from "react-router";

// More specific paths first, because the first match wins.
const TITLES = [
  [/^\/login/, "Log in"],
  [/^\/register/, "Create account"],
  [/^\/dashboard/, "Dashboard"],
  [/^\/library/, "My Library"],
  [/^\/upload/, "Upload paper"],
  [/^\/papers\/[^/]+\/read/, "Reading"],
  [/^\/papers\/[^/]+\/chat/, "Chat"],
  [/^\/papers\/[^/]+/, "Paper details"],
  [/^\/settings/, "Settings"],
];

// Sets the browser tab title on every page change (also helps screen readers).
export default function RouteTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === "/") {
      document.title = "Thesora: study smarter with your research papers";
      return;
    }
    const match = TITLES.find(([pattern]) => pattern.test(pathname));
    document.title = `${match ? match[1] : "Page not found"} | Thesora`;
  }, [pathname]);

  return null;
}
