// Save as src/hooks/useLogoStyle.js
import { useEffect, useState } from "react";
import api from "../api/api.js";

const QUERY = "(max-width: 1180px)";

export default function useLogoStyle() {
  const [settings, setSettings] = useState(null);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(QUERY).matches);

  useEffect(() => {
    api.get("/site-settings").then((res) => setSettings(res.data.settings)).catch(() => {});
    const mq = window.matchMedia(QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const x = settings
    ? isMobile ? settings.logoOffsetMobile : settings.logoOffsetDesktop
    : 0;
  return { position: "relative", left: x };
}