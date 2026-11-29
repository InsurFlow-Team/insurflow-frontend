import { useState, useRef, useEffect, useCallback } from "react";
import {
  checkForDuplicateIncident,
  linkReportToClaim,
} from "../api/accidents.service";
import { parseContractError, type ContractErrorInfo } from "../api/contractErrors";
import { getApiErrorMessage } from "../api/client";
import type {
  AccidentIntakeDraft,
  DuplicateClaimCandidate,
} from "../types/accidents";

export type DuplicateCheckState = "idle" | "checking" | "done" | "error";

export interface UseDuplicateCheckProps {
  draft: AccidentIntakeDraft;
  onDuplicateGateChange?: (blocked: boolean) => void;
  onOverrideReasonChange?: (reason: string) => void;
  onCheckResultChange?: (result: {
    state: DuplicateCheckState;
    verificationUnavailable: boolean;
    candidateCount: number;
    inputKey: string;
  }) => void;
  previewResult?: DuplicateCheckPreviewResult;
}

export interface DuplicateCheckPreviewResult {
  candidates: DuplicateClaimCandidate[];
  verificationUnavailable?: boolean;
}

export function getPalestineIncidentOffset(date: string, time: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Gaza",
    timeZoneName: "longOffset",
  }).formatToParts(new Date(`${date}T${time}:00Z`));
  const offset = parts.find((part) => part.type === "timeZoneName")?.value;
  const match = offset?.match(/^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/);
  if (!match) throw new Error("Palestine timezone offset is unavailable");
  return `${match[1]}${match[2].padStart(2, "0")}:${match[3] ?? "00"}`;
}

function isIncidentDuplicateResponse(value: unknown): value is import("../types/accidents").IncidentDuplicateCheckResponse {
  if (!value || typeof value !== "object") return false;
  const response = value as Record<string, unknown>;
  return typeof response.windowHours === "number" &&
    typeof response.checkedAt === "string" &&
    typeof response.truncated === "boolean" &&
    Array.isArray(response.matches) &&
    response.matches.every((match) => {
      if (!match || typeof match !== "object") return false;
      const item = match as Record<string, unknown>;
      return typeof item.incidentId === "string" &&
        typeof item.incidentNumber === "string" &&
        (typeof item.incidentAt === "string" || item.incidentAt === null) &&
        typeof item.incidentDate === "string" &&
        (item.timeBasis === "EXACT" || item.timeBasis === "DATE_ONLY") &&
        (typeof item.governorate === "string" || item.governorate === null) &&
        (typeof item.distanceKm === "number" || item.distanceKm === null) &&
        typeof item.claimsCount === "number" &&
        Array.isArray(item.matchedPlates) &&
        item.matchedPlates.every((plate) => plate && typeof plate === "object" &&
          typeof (plate as Record<string, unknown>).plateNumber === "string" &&
          ["INSURED", "THIRD_PARTY", "OTHER"].includes((plate as Record<string, unknown>).vehicleRole as string));
    });
}

export function useDuplicateCheck({
  draft,
  onDuplicateGateChange,
  onOverrideReasonChange,
  previewResult,
}: UseDuplicateCheckProps) {
  const isPreview = Boolean(previewResult);
  const [state, setState] = useState<DuplicateCheckState>(isPreview ? "done" : "idle");
  const [candidates, setCandidates] = useState<DuplicateClaimCandidate[]>(previewResult?.candidates ?? []);
  const [contractError, setContractError] = useState<ContractErrorInfo | null>(
    null,
  );
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideConfirmed, setOverrideConfirmed] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [verificationUnavailable, setVerificationUnavailable] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const relevantVehicles =
    draft.vehicleInvolvement === "MULTI_VEHICLE"
      ? draft.vehicles
      : draft.vehicles.slice(0, 1);

  const plates = relevantVehicles
    .map((v) => v.plateNumber.trim().toUpperCase())
    .filter(Boolean);

  const latitudeValue = Number(draft.location.latitude);
  const longitudeValue = Number(draft.location.longitude);
  const hasLocationValues = draft.location.latitude.trim() !== "" || draft.location.longitude.trim() !== "";
  const hasCoordinates =
    draft.location.latitude.trim() !== "" && draft.location.longitude.trim() !== "" &&
    Number.isFinite(latitudeValue) &&
    Number.isFinite(longitudeValue);

  const canCheck = draft.incidentDate.trim() !== "" && draft.incidentTime.trim() !== "" && plates.length > 0 && plates.length <= 10 && (!hasLocationValues || hasCoordinates);
  const incompleteCheck = Boolean(draft.incidentDate.trim() && plates.length && !canCheck);
  const incompleteReason = plates.length > 10
    ? "plateLimit"
    : hasLocationValues && !hasCoordinates
      ? "location"
      : !draft.incidentTime.trim()
        ? "time"
        : null;
  const checkKey = [
    draft.incidentDate.trim(),
    draft.incidentTime.trim(),
    plates.slice().sort().join(","),
    draft.location.latitude.trim(),
    draft.location.longitude.trim(),
  ].join("|");

  const checkVersionRef = useRef(0);
  const inFlightRef = useRef(false);

  const performCheck = useCallback(async () => {
    if (isPreview) return;
    if ((!canCheck && !incompleteCheck) || inFlightRef.current) return;

    const version = ++checkVersionRef.current;
    inFlightRef.current = true;
    setState("checking");
    setContractError(null);
    setVerificationUnavailable(false);
    setTruncated(false);

    try {
      if (!canCheck) {
        setState("error");
        setVerificationUnavailable(true);
        onDuplicateGateChange?.(false);
        return;
      }
      const timezone = getPalestineIncidentOffset(draft.incidentDate, draft.incidentTime);
      const response = await checkForDuplicateIncident({
        incidentAt: `${draft.incidentDate}T${draft.incidentTime}:00${timezone}`,
        plateNumbers: plates,
        ...(hasCoordinates ? { latitude: latitudeValue, longitude: longitudeValue } : {}),
      });

      if (version !== checkVersionRef.current) return;

      if (!isIncidentDuplicateResponse(response)) throw new Error("Malformed incident duplicate-check response");
      const authoritativeMatches = response.matches;
      setTruncated(Boolean(response.truncated));
      setCandidates(authoritativeMatches.map((match) => ({
        claimId: match.incidentId,
        claimNumber: match.incidentNumber,
        status: "NEW" as const,
        incidentDate: match.incidentDate,
        incidentTime: match.timeBasis === "EXACT" && match.incidentAt ? match.incidentAt.slice(11, 16) : null,
        locationAddress: match.governorate,
        plateNumbers: match.matchedPlates.map((plate) => plate.plateNumber),
        matchStrength: "MEDIUM" as const,
        signals: { plate: true, date: true, time: match.timeBasis === "EXACT", location: match.distanceKm !== null },
        source: "AUTHORITATIVE" as const,
        timeBasis: match.timeBasis,
        governorate: match.governorate,
        distanceKm: match.distanceKm,
        claimsCount: match.claimsCount,
        matchedPlates: match.matchedPlates,
      })));
      setState("done");
      onDuplicateGateChange?.(false);
    } catch (error) {
      setVerificationUnavailable(true);
      setState("error");
      setContractError(parseContractError(error));
      onDuplicateGateChange?.(false);
    } finally {
      if (version === checkVersionRef.current) {
        inFlightRef.current = false;
      }
    }
  }, [
    isPreview,
    canCheck,
    incompleteCheck,
    draft.incidentDate,
    draft.incidentTime,
    plates,
    hasCoordinates,
    latitudeValue,
    longitudeValue,
    onDuplicateGateChange,
  ]);

  const performCheckRef = useRef(performCheck);
  performCheckRef.current = performCheck;

  useEffect(() => {
    if (isPreview) {
      setState("done");
      setCandidates(previewResult?.candidates ?? []);
      setVerificationUnavailable(Boolean(previewResult?.verificationUnavailable));
      onDuplicateGateChange?.(false);
      return;
    }
    checkVersionRef.current += 1;
    inFlightRef.current = false;
    setState("idle");
    setCandidates([]);
    setContractError(null);
    setVerificationUnavailable(false);
    setTruncated(false);
    setLinkError(null);
    setOverrideReason("");
    setOverrideConfirmed(false);
    onDuplicateGateChange?.(false);

    if (!canCheck) {
      if (incompleteCheck) {
        setState("error");
        setVerificationUnavailable(true);
      }
      return;
    }

    const timer = window.setTimeout(() => {
      void performCheckRef.current();
    }, 400);

    return () => window.clearTimeout(timer);
  }, [checkKey, canCheck, incompleteCheck, isPreview, onDuplicateGateChange, previewResult]);

  const linkClaim = useCallback(
    async (candidate: DuplicateClaimCandidate) => {
      if (isPreview) return;
      setLinkingId(candidate.claimId);
      setContractError(null);
      setLinkError(null);

      try {
        await linkReportToClaim(candidate.claimId, {
          source: draft.source || "CALL_CENTER",
          callerRelationship:
            draft.source === "CALL_CENTER" ? draft.callerRelationship : null,
          incidentDate: draft.incidentDate,
          incidentTime: draft.incidentTime || null,
          description: draft.description || null,
          location: hasCoordinates
            ? {
                latitude: latitudeValue,
                longitude: longitudeValue,
                address: draft.location.description || undefined,
              }
            : null,
          plateNumbers: plates,
        });

        window.location.href = `/claims/${candidate.claimId}`;
      } catch (error) {
        // Never discard the in-progress FNOL draft or imply that a relationship
        // exists when backend persistence was rejected/unavailable.
        setLinkError(getApiErrorMessage(error));
      } finally {
        setLinkingId(null);
      }
    },
    [draft, hasCoordinates, isPreview, latitudeValue, longitudeValue, plates],
  );

  const confirmOverride = useCallback(() => {
    if (!overrideReason.trim()) return;
    setOverrideConfirmed(true);
    onDuplicateGateChange?.(false);
    onOverrideReasonChange?.(overrideReason.trim());
  }, [overrideReason, onDuplicateGateChange, onOverrideReasonChange]);

  return {
    state,
    candidates,
    contractError,
    verificationUnavailable,
    truncated,
    linkError,
    overrideReason,
    setOverrideReason,
    overrideConfirmed,
    linkingId,
    plates,
    canCheck,
    incompleteCheck,
    incompleteReason,
    inputKey: checkKey,
    hasHighMatch: candidates.some(
      (c) => c.source !== "LOCAL_FALLBACK" && c.matchStrength === "HIGH",
    ),
    performCheck,
    linkClaim,
    confirmOverride,
  };
}
