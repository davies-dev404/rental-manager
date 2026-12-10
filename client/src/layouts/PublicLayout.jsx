import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import PublicFooter from "@/components/public/PublicFooter";
import PublicNavbar from "@/components/public/PublicNavbar";
import "./public.css";

export default function PublicLayout({ children }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="mf-site">
      <PublicNavbar />
      {children}
      <PublicFooter />
    </div>
  );
}
