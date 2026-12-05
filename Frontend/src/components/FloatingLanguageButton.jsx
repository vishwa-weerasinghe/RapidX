import { useLocation } from "react-router-dom";
import LanguageSwitcher from "./LanguageSwitcher";

export default function FloatingLanguageButton() {
  const { pathname } = useLocation();

  if (pathname === "/" || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <LanguageSwitcher variant="fab" placement="top" />
    </div>
  );
}
