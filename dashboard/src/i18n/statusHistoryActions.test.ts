import { describe, expect, it } from "vitest";

import {
  KNOWN_STATUS_HISTORY_ACTIONS,
  statusHistoryActionKey,
} from "./statusHistoryActions";
import { CLAIM_TRANSITIONS } from "../domain/claimLifecycle";
import { ar } from "./messages.ar";
import { en } from "./messages.en";

describe("statusHistoryActionKey", () => {
  it("maps every documented backend action to a key present in both locales", () => {
    for (const action of KNOWN_STATUS_HISTORY_ACTIONS) {
      const key = statusHistoryActionKey(action);
      expect(key, `action "${action}"`).not.toBeNull();
      expect(en[key!], `en ${key}`).toBeTruthy();
      expect(ar[key!], `ar ${key}`).toBeTruthy();
      expect(ar[key!]).not.toBe(en[key!]);
    }
  });

  it("covers every verified CLAIM_TRANSITIONS action (drift guard)", () => {
    for (const transition of CLAIM_TRANSITIONS) {
      expect(
        statusHistoryActionKey(transition.action),
        `transition action "${transition.action}"`,
      ).not.toBeNull();
    }
  });

  it("matches exact strings only — never substrings or near-misses", () => {
    expect(statusHistoryActionKey("Claim Created")).toBe(
      "statusAction.claimCreated",
    );
    expect(statusHistoryActionKey("Evidence Uploaded")).toBe(
      "statusAction.evidenceUploaded",
    );
    expect(statusHistoryActionKey("Claim Created today")).toBeNull();
    expect(statusHistoryActionKey("Assignment Pending Acceptance!")).toBeNull();
    expect(statusHistoryActionKey("claim created")).toBeNull();
    expect(statusHistoryActionKey("Evidence uploaded")).toBeNull();
    expect(statusHistoryActionKey("Evidence Uploaded by adjuster")).toBeNull();
  });

  it("maps every live-verified and contract-verified system event", () => {
    expect(statusHistoryActionKey("Accident Details Recorded")).toBe(
      "statusAction.accidentDetailsRecorded",
    );
    expect(statusHistoryActionKey("Location Captured")).toBe(
      "statusAction.locationCaptured",
    );
    expect(statusHistoryActionKey("Signature Captured")).toBe(
      "statusAction.signatureCaptured",
    );
    expect(statusHistoryActionKey("Repair Order Created")).toBe(
      "statusAction.repairOrderCreated",
    );
    expect(statusHistoryActionKey("Repair Order IN_REPAIR")).toBe(
      "statusAction.repairOrderInRepair",
    );
    expect(statusHistoryActionKey("Repair Order READY")).toBe(
      "statusAction.repairOrderReady",
    );
    expect(statusHistoryActionKey("Repair Order DELIVERED")).toBe(
      "statusAction.repairOrderDelivered",
    );
    expect(statusHistoryActionKey("Payment Recorded")).toBe(
      "statusAction.paymentRecorded",
    );
    expect(statusHistoryActionKey("Claim Closed")).toBe(
      "statusAction.claimClosed",
    );

    expect(statusHistoryActionKey("repair order created")).toBeNull();
    expect(statusHistoryActionKey("Repair Order DELIVERED by garage")).toBeNull();
    expect(statusHistoryActionKey("Repair Order READY ")).toBeNull();
    expect(statusHistoryActionKey("Payment recorded")).toBeNull();
    expect(statusHistoryActionKey("Claim Closed yesterday")).toBeNull();
    expect(statusHistoryActionKey("Location Captured by admin")).toBeNull();
  });

  it("keeps contract-unverified event strings raw until the owner confirms them", () => {
    expect(statusHistoryActionKey("Estimate Added")).toBeNull();
    expect(statusHistoryActionKey("Estimate Approved")).toBeNull();
    expect(statusHistoryActionKey("Discharge Created")).toBeNull();
    expect(statusHistoryActionKey("Discharge Signed")).toBeNull();
    expect(statusHistoryActionKey("Vehicle Confirmed")).toBeNull();
  });

  it("returns null for unknown, empty or missing actions", () => {
    expect(statusHistoryActionKey("Reassigned")).toBeNull();
    expect(statusHistoryActionKey("Inspection Resumed")).toBeNull();
    expect(statusHistoryActionKey("")).toBeNull();
    expect(statusHistoryActionKey(null)).toBeNull();
    expect(statusHistoryActionKey(undefined)).toBeNull();
  });
});
