import { expect, it } from "vitest";
import { invalidateRestoredLocationConfirmation } from "./accidentDraftSafety";
import type { AccidentIntakeDraft } from "../types/accidents";

it("keeps restored coordinates but requires a fresh pin confirmation", () => {
  const draft = { location: { description: "Ramallah", latitude: "31.9", longitude: "35.2", pinConfirmed: true } } as AccidentIntakeDraft;
  const restored = invalidateRestoredLocationConfirmation(draft);
  expect(restored.location).toMatchObject({ latitude: "31.9", longitude: "35.2", pinConfirmed: false });
});
