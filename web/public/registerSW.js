if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    Promise.all(registrations.map((r) => r.unregister())).then((unregistered) => {
      if (typeof caches !== 'undefined') {
        caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => {
          if (unregistered.some(Boolean)) {
            window.location.reload();
          }
        });
      } else if (unregistered.some(Boolean)) {
        window.location.reload();
      }
    });
  });
}
