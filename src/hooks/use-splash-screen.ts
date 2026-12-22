import { useEffect } from "react";

// Fades out the splash of index.html, which covers the page until React has rendered.
export function useSplashScreen() {
  useEffect(() => {
    document.querySelector("[data-splash]")?.classList.add("loaded");
  }, []);
}
