let googleScriptPromise = null;

export function loadGoogleIdentity() {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google);
  }

  if (googleScriptPromise) {
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (window.google?.accounts?.id) {
          resolve(window.google);
        } else {
          reject(
            new Error("Google Identity Services failed to initialize.")
          );
        }
      });

      existingScript.addEventListener("error", () => {
        reject(
          new Error("Google Identity Services failed to load.")
        );
      });

      return;
    }

    const script = document.createElement("script");

    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google);
      } else {
        reject(
          new Error("Google Identity Services failed to initialize.")
        );
      }
    };

    script.onerror = () => {
      reject(
        new Error("Google Identity Services failed to load.")
      );
    };

    document.head.appendChild(script);
  });

  return googleScriptPromise;
}