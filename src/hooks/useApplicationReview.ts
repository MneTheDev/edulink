/**
 * useApplicationReview
 *
 * Provides school-admin review actions that call the refactored
 * applications-review-status Edge Function.
 *
 * Usage:
 *   const { accept, reject, waitlist, markUnderReview, loading, error } =
 *     useApplicationReview();
 *
 *   await accept({ application_id, preference_id });
 *   await reject({ application_id, preference_id, rejection_reason });
 */

import { useState, useCallback } from "react";
import { reviewApplicationStatus } from "@/services/applications";
import type {
  ApplicationsReviewStatusResponse,
  ReviewAcceptRequest,
  ReviewNonAcceptRequest,
} from "@/types/edge.types";

interface ReviewState {
  loading: boolean;
  error: string | null;
  lastResult: ApplicationsReviewStatusResponse | null;
}

export function useApplicationReview() {
  const [state, setState] = useState<ReviewState>({
    loading: false,
    error: null,
    lastResult: null,
  });

  const run = useCallback(
    async (
      req: ReviewNonAcceptRequest | ReviewAcceptRequest,
    ): Promise<ApplicationsReviewStatusResponse | null> => {
      setState({ loading: true, error: null, lastResult: null });
      try {
        const result = await reviewApplicationStatus(req);
        setState({ loading: false, error: null, lastResult: result });
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setState({ loading: false, error: message, lastResult: null });
        return null;
      }
    },
    [],
  );

  /** Accept one preference — siblings auto-rejected by the Edge Function */
  const accept = useCallback(
    (params: { application_id: string; preference_id: string; notes?: string }) =>
      run({ ...params, new_status: "accepted" }),
    [run],
  );

  /** Reject a single preference */
  const reject = useCallback(
    (params: {
      application_id: string;
      preference_id: string;
      rejection_reason?: string;
      notes?: string;
    }) => run({ ...params, new_status: "rejected" }),
    [run],
  );

  /** Move a single preference to the waitlist */
  const waitlist = useCallback(
    (params: { application_id: string; preference_id: string; notes?: string }) =>
      run({ ...params, new_status: "waitlisted" }),
    [run],
  );

  /** Mark a single preference as under review */
  const markUnderReview = useCallback(
    (params: { application_id: string; preference_id: string; notes?: string }) =>
      run({ ...params, new_status: "under_review" }),
    [run],
  );

  return {
    accept,
    reject,
    waitlist,
    markUnderReview,
    loading: state.loading,
    error:   state.error,
    lastResult: state.lastResult,
  };
}
