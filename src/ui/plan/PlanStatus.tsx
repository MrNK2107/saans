"use client";
/** The Today page's loading announcement and its retryable error. */
import type { PlanResponse } from "../api";
import type { Result } from "../useRequest";
import { useT } from "../useT";

interface Props {
  result: Result<PlanResponse> | null;
  onRetry: () => void;
}

/** Announces loading while the plan is on its way, and offers a retry if it failed. */
export function PlanStatus({ result, onRetry }: Props) {
  const { t } = useT();
  return (
    <>
      <div aria-live="polite" aria-busy={!result}>
        {!result && <p className="status">{t("state.loading")}</p>}
      </div>
      {result && "error" in result && (
        <div className="alert" role="alert">
          <p>{result.error || t("state.error")}</p>
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            {t("state.retry")}
          </button>
        </div>
      )}
    </>
  );
}
