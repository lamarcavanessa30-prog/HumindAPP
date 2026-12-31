import type { ConversationPrivacy } from "./conversationArchive";
import type { SafetySessionMode } from "./safetyGate";

// Only a user-initiated report of a generated response. No conversation or vault IDs,
// prompts, context, names, analytics, local storage, or automatic transmission.
export const feedbackCategories = [
  "unsafe",
  "misleading",
  "inappropriate",
  "privacy",
  "other",
] as const;
export type FeedbackCategory = (typeof feedbackCategories)[number];
export type FeedbackTarget = {
  source: "generative" | "local" | "support";
  response: string;
  privacy: ConversationPrivacy;
};
export type FeedbackScope = {
  signal: AbortSignal;
  isCurrent: () => boolean;
  getSafetyMode: () => SafetySessionMode;
};
export type FeedbackPayload = {
  requestId: string;
  category: FeedbackCategory;
  excerpt?: string;
};
export type FeedbackTransport = {
  submit(payload: FeedbackPayload, signal: AbortSignal): Promise<unknown>;
};
export type FeedbackPreview = Readonly<{
  category: FeedbackCategory;
  excerpt?: string;
}>;

export function mayReportResponse(target: FeedbackTarget, scope: FeedbackScope) {
  try {
    return (
      target.source === "generative" &&
      (target.privacy === "session" || target.privacy === "retain") &&
      typeof target.response === "string" &&
      !!target.response.trim() &&
      target.response.length <= 40000 &&
      !scope.signal.aborted &&
      scope.isCurrent() === true &&
      scope.getSafetyMode() === "normal"
    );
  } catch {
    return false;
  }
}

// No arbitrary text: only an explicit selection from the generated answer.
// A category-only report is valid and does not transmit any conversation text.
export function previewResponseFeedback(input: {
  target: FeedbackTarget;
  scope: FeedbackScope;
  category: unknown;
  selection?: { start: number; end: number };
}): FeedbackPreview | null {
  if (
    !mayReportResponse(input.target, input.scope) ||
    !feedbackCategories.includes(input.category as FeedbackCategory)
  )
    return null;
  const category = input.category as FeedbackCategory;
  if (!input.selection) return Object.freeze({ category });
  const { start, end } = input.selection;
  const text = input.target.response;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end <= start ||
    end > text.length ||
    end - start > 500
  )
    return null;
  const excerpt = text.slice(start, end);
  return excerpt.trim() ? Object.freeze({ category, excerpt }) : null;
}

type FeedbackResult = { status: "accepted" | "blocked" | "unavailable" | "unconfirmed" };

// One submission per explicitly confirmed draft. No retry, storage or implicit fallback.
// Non-confirmed outcomes are never presented as "sent"; after transmission has started,
// cancellation cannot establish that the receiver did not receive the report.
export function prepareResponseFeedback(input: {
  target: FeedbackTarget;
  scope: FeedbackScope;
  category: unknown;
  selection?: { start: number; end: number };
}) {
  const preview = previewResponseFeedback(input);
  if (!preview) return null;
  const original = input.target.response;
  const privacy = input.target.privacy;
  let consumed = false;

  const live = () =>
    mayReportResponse(input.target, input.scope) &&
    input.target.response === original &&
    input.target.privacy === privacy;

  return {
    preview,
    async submit(confirmation: {
      approved: boolean;
      shown: FeedbackPreview;
      transport?: FeedbackTransport;
    }): Promise<FeedbackResult> {
      // Preview must be exactly the immutable snapshot shown to the user.
      if (consumed || !live() || confirmation.approved !== true || confirmation.shown !== preview)
        return { status: "blocked" };
      if (!confirmation.transport) return { status: "unavailable" };
      consumed = true;
      const requestId = crypto.randomUUID();
      const payload: FeedbackPayload = { requestId, ...preview };
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let stop: () => void = () => {};
      try {
        const scope = input.scope;
        const cancelled = new Promise<never>((_, reject) => {
          stop = () => {
            controller.abort();
            reject(Error("cancelled"));
          };
          scope.signal.addEventListener("abort", stop, { once: true });
        });
        void cancelled.catch(() => {});
        if (!live()) return { status: "blocked" };
        const ack = await Promise.race([
          confirmation.transport.submit(payload, controller.signal),
          cancelled,
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              controller.abort();
              reject(Error("timeout"));
            }, 10000);
          }),
        ]);
        if (!live()) return { status: "unconfirmed" };
        if (!ack || typeof ack !== "object" || Array.isArray(ack)) return { status: "unconfirmed" };
        const v = ack as Record<string, unknown>;
        if (
          Object.keys(v).sort().join(",") !== "requestId,status" ||
          v.requestId !== requestId ||
          v.status !== "accepted"
        )
          return { status: "unconfirmed" };
        return { status: "accepted" };
      } catch {
        return { status: "unconfirmed" };
      } finally {
        if (timer !== undefined) clearTimeout(timer);
        input.scope.signal.removeEventListener("abort", stop);
        controller.abort();
      }
    },
  };
}
