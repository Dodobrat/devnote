// `virtual:pwa-register/react` in the browser tests: no service worker, so never an update to offer.
export function useRegisterSW() {
  return {
    needRefresh: [false, () => {}],
    offlineReady: [false, () => {}],
    updateServiceWorker: async () => {},
  } as const;
}
