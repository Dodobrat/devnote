import { installPromptAtom, jotaiStore } from "~/store/atoms";

// The browser offers to install while the page loads, before the button that uses the offer is on the screen.
export function watchInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    jotaiStore.set(installPromptAtom, event);
  });
  window.addEventListener("appinstalled", () => {
    jotaiStore.set(installPromptAtom, null);
  });
}
