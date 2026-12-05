"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/i18n-provider";
import { isScorePath, SCORE_SW_EVENT, SCORE_SW_PATH } from "@/lib/score";

type SwState = "registered" | "update-ready" | "unsupported" | "error";

function emit(state: SwState, message?: string) {
  window.dispatchEvent(
    new CustomEvent<{ state: SwState; message?: string }>(SCORE_SW_EVENT, {
      detail: { state, message },
    }),
  );
}

/**
 * Registers the scorer worker only while the app is inside /score.
 * Portal pages never mount this component and never install a worker.
 */
export function ScorePwaRegister() {
  const { t } = useI18n();

  useEffect(() => {
    if (!isScorePath(window.location.pathname)) return;

    if (!("serviceWorker" in navigator)) {
      emit("unsupported");
      return;
    }

    let cancelled = false;

    function watch(registration: ServiceWorkerRegistration) {
      if (registration.waiting && navigator.serviceWorker.controller) {
        emit("update-ready");
      }
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (
            !cancelled &&
            installing.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            emit("update-ready");
          }
        });
      });
    }

    async function register() {
      try {
        const registration = await navigator.serviceWorker.register(SCORE_SW_PATH, {
          scope: "/score",
        });
        if (cancelled) return;
        watch(registration);
        emit("registered");
      } catch (error) {
        if (!cancelled) {
          emit("error", error instanceof Error ? error.message : t("scorer.sw.registerError"));
        }
      }
    }

    void register();

    return () => {
      cancelled = true;
    };
  }, [t]);

  return null;
}
