let googleScriptPromise = null;

export function loadGoogleIdentity() {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve(window.google);
  }

  if (googleScriptPromise) {
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise((resolve, reject) => {
    let script = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    const handleLoad = () => {
      if (window.google?.accounts?.oauth2) {
        resolve(window.google);
      } else {
        googleScriptPromise = null;
        reject(
          new Error("Google Identity Services failed to initialize.")
        );
      }
    };

    const handleError = () => {
      googleScriptPromise = null;
      reject(
        new Error("Google Identity Services failed to load.")
      );
    };

    if (script) {
      script.addEventListener("load", handleLoad, { once: true });
      script.addEventListener("error", handleError, { once: true });
      return;
    }

    script = document.createElement("script");

    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;

    script.onload = handleLoad;
    script.onerror = handleError;

    document.head.appendChild(script);
  });

  return googleScriptPromise;
}