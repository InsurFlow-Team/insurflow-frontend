import type { AccidentIntakeDraft } from "../types/accidents";

/** Local drafts retain the reported location but require a fresh officer pin confirmation. */
export function invalidateRestoredLocationConfirmation(draft: AccidentIntakeDraft): AccidentIntakeDraft {
  return { ...draft, location: { ...draft.location, pinConfirmed: false } };
}
