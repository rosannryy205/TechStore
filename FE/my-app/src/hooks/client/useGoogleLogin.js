import { useEffect, useEffectEvent, useRef, useState } from "react";
import { loginWithGoogle } from "../../services/api/client/authService";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
let scriptLoad;

const loadGoogleIdentity = () => {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  scriptLoad ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;

    const fail = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error("Google Identity Services unavailable"));
    };
    const timeout = window.setTimeout(fail, 10000);
    script.onerror = fail;
    script.onload = () => {
      const identity = window.google?.accounts?.id;
      if (!identity) return fail();
      window.clearTimeout(timeout);
      resolve(identity);
    };
    document.head.append(script);
  }).catch((error) => {
    scriptLoad = undefined;
    throw error;
  });
  return scriptLoad;
};

export function useGoogleLogin({ isOpen, isPasswordSubmitting, onSuccess, onError }) {
  const buttonRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCredential = useEffectEvent(async ({ credential }, signal) => {
    if (isPasswordSubmitting || signal.aborted) return;
    setIsSubmitting(true);
    try {
      await loginWithGoogle(credential, signal);
      if (!signal.aborted) await onSuccess(signal);
    } catch (error) {
      if (!signal.aborted) onError(error.message || "Vui lòng thử lại.");
    } finally {
      if (!signal.aborted) setIsSubmitting(false);
    }
  });

  const reportLoadError = useEffectEvent(() => {
    onError("Không tải được nút Google. Hãy mở lại hộp thoại để thử lại.");
  });

  useEffect(() => {
    const button = buttonRef.current;
    if (!isOpen || !GOOGLE_CLIENT_ID || !button) return;

    const controller = new AbortController();
    const { signal } = controller;
    let resizeObserver;
    let renderFrame;
    let isRequestPending = false;

    loadGoogleIdentity().then((identity) => {
      if (signal.aborted) return;
      identity.initialize({
        client_id: GOOGLE_CLIENT_ID,
        ux_mode: "popup",
        use_fedcm_for_button: true,
        callback: async (response) => {
          if (!response?.credential || isRequestPending || signal.aborted) return;
          isRequestPending = true;
          try {
            await handleCredential(response, signal);
          } finally {
            isRequestPending = false;
          }
        },
      });

      let previousWidth = 0;
      const renderButton = () => {
        renderFrame = undefined;
        const width = Math.min(button.clientWidth, 400);
        if (width === 0 || width === previousWidth) return;
        previousWidth = width;
        button.replaceChildren();
        identity.renderButton(button, {
          theme: "outline",
          size: "large",
          text: "signin_with",
          locale: "vi",
          width,
        });
      };
      resizeObserver = new ResizeObserver(() => {
        if (renderFrame !== undefined) window.cancelAnimationFrame(renderFrame);
        renderFrame = window.requestAnimationFrame(renderButton);
      });
      resizeObserver.observe(button);
    }).catch(() => {
      if (!signal.aborted) reportLoadError();
    });

    return () => {
      controller.abort();
      resizeObserver?.disconnect();
      if (renderFrame !== undefined) window.cancelAnimationFrame(renderFrame);
      button.replaceChildren();
      if (isRequestPending) setIsSubmitting(false);
    };
  }, [isOpen]);

  return { buttonRef, isConfigured: Boolean(GOOGLE_CLIENT_ID), isSubmitting };
}
