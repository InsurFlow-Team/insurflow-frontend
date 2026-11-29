import { useCallback, useState } from "react";
import type {
  AccidentEvidenceDraft,
  AccidentEvidenceType,
  AccidentIntakeDraft,
  AccidentIntakeDraftUpdates,
  AccidentIntakeSource,
  AccidentLocationDraftUpdates,
  AccidentVehicleDraft,
  AccidentVehicleDraftUpdates,
  AccidentVehicleLookupStatus,
  AccidentPartyDraft,
  AccidentPartyRole,
  AccidentDamagedPropertyDraft,
  AccidentDamagedPropertyDraftUpdates,
} from "../types/accidents";
import type { PolicyVerificationResponse } from "../types";

export type IntakeStep = 1 | 2 | 3;

type PartyUpdates = Partial<Omit<AccidentPartyDraft, "clientId">>;

function createClientId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptyVehicle(): AccidentVehicleDraft {
  return {
    clientId: createClientId(),
    plateNumber: "",
    make: "",
    model: "",
    year: "",
    color: "",
    vehicleId: null,
    policyId: null,
    customerId: null,
    lookupStatus: "idle",
    verifiedPolicy: null,
    thirdPartyInsurer: "",
    reportReference: "",
  };
}

function createEmptyDamagedProperty(): AccidentDamagedPropertyDraft {
  return {
    clientId: createClientId(),
    propertyType: "",
    description: "",
    ownerName: null,
    estimatedDamageValue: null,
  };
}

function createAutoDriverParty(
  policy: PolicyVerificationResponse,
  vehicleClientId: string,
): AccidentPartyDraft {
  return {
    clientId: createClientId(),
    role: "DRIVER",
    fullName: policy.customer.fullName,
    phone: policy.customer.phone,
    nationalId: "",
    licenseNumber: "",
    vehicleClientId,
    autoCreated: true,
  };
}

function withAutoDriverParty(
  parties: AccidentPartyDraft[],
  policy: PolicyVerificationResponse | null,
  vehicleClientId: string,
  source: AccidentIntakeSource | "",
): AccidentPartyDraft[] {
  if (!policy || source !== "DRIVER_APP") return parties;
  if (parties.some((party) => party.role === "DRIVER")) return parties;
  return [...parties, createAutoDriverParty(policy, vehicleClientId)];
}

function withoutAutoPartiesForVehicle(
  parties: AccidentPartyDraft[],
  vehicleClientId: string,
): AccidentPartyDraft[] {
  return parties.filter(
    (party) =>
      !(party.autoCreated && party.vehicleClientId === vehicleClientId),
  );
}

function withoutAutoParties(
  parties: AccidentPartyDraft[],
): AccidentPartyDraft[] {
  return parties.filter((party) => !party.autoCreated);
}

function createInitialDraft(): AccidentIntakeDraft {
  return {
    source: "",
    callerRelationship: null,
    vehicleInvolvement: "",
    incidentType: "",
    incidentDate: "",
    incidentTime: "",
    description: "",
    location: {
      description: "",
      latitude: "",
      longitude: "",
      pinConfirmed: false,
    },
    estimatedSpeedKph: "",
    vehicles: [createEmptyVehicle()],
    parties: [],
    evidence: [],
    insuredVehicleClientId: null,
    damagedProperties: [],
    verifiedPolicy: null,
    duplicateOverrideReason: null,
  };
}

export function useAccidentIntake(initialDraft?: AccidentIntakeDraft) {
  const [currentStep, setCurrentStep] = useState<IntakeStep>(1);
  const [draft, setDraft] = useState<AccidentIntakeDraft>(
    () => initialDraft ?? createInitialDraft(),
  );

  const updateDraft = useCallback((updates: AccidentIntakeDraftUpdates) => {
    setDraft((current) => {
      const next = {
        ...current,
        ...updates,
      };

      const incidentDateChanged =
        updates.incidentDate !== undefined &&
        updates.incidentDate !== current.incidentDate &&
        current.incidentDate !== "";

      if (!incidentDateChanged || updates.verifiedPolicy !== undefined) {
        return next;
      }

      return {
        ...next,
        verifiedPolicy: null,
        vehicles: current.vehicles.map((vehicle) => ({
          ...vehicle,
          lookupStatus: "idle",
          verifiedPolicy: null,
          vehicleId: null,
          policyId: null,
          customerId: null,
        })),
        parties: withoutAutoParties(next.parties),
      };
    });
  }, []);

  const updateLocation = useCallback(
    (updates: AccidentLocationDraftUpdates) => {
      setDraft((current) => ({
        ...current,
        location: {
          ...current.location,
          ...updates,
        },
      }));
    },
    [],
  );

  const beginVehicleLookup = useCallback((clientId: string) => {
    setDraft((current) => ({
      ...current,
      vehicles: current.vehicles.map((vehicle) =>
        vehicle.clientId === clientId
          ? {
              ...vehicle,
              lookupStatus: "checking",
              verifiedPolicy: null,
              vehicleId: null,
              policyId: null,
              customerId: null,
            }
          : vehicle,
      ),
    }));
  }, []);

  const setVehicleLookupResult = useCallback(
    (clientId: string, response: PolicyVerificationResponse) => {
      setDraft((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) => {
          if (vehicle.clientId !== clientId) return vehicle;

          const vehicleInfo = response.vehicle;
          const policyInfo = response.policy;
          const customerInfo = response.customer;

          return {
            ...vehicle,
            lookupStatus: "found",
            verifiedPolicy: response,
            vehicleId: vehicleInfo?.id ?? vehicle.vehicleId ?? null,
            policyId: policyInfo?.id ?? vehicle.policyId ?? null,
            customerId: customerInfo?.id ?? vehicle.customerId ?? null,
            plateNumber: vehicleInfo?.plateNumber ?? vehicle.plateNumber,
            make: vehicleInfo?.make ?? vehicle.make,
            model: vehicleInfo?.model ?? vehicle.model,
            year:
              vehicleInfo?.year !== undefined && vehicleInfo?.year !== null
                ? String(vehicleInfo.year)
                : vehicle.year,
            color: vehicleInfo?.color ?? vehicle.color,
          };
        }),
        parties: withAutoDriverParty(
          current.parties,
          response,
          clientId,
          current.source,
        ),
      }));
    },
    [],
  );

  const setVehicleLookupFailure = useCallback(
    (
      clientId: string,
      status: Extract<AccidentVehicleLookupStatus, "notFound" | "ambiguous" | "unavailable">,
    ) => {
      setDraft((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) =>
          vehicle.clientId === clientId
            ? {
                ...vehicle,
                lookupStatus: status,
                verifiedPolicy: null,
                vehicleId: null,
                policyId: null,
                customerId: null,
              }
            : vehicle,
        ),
        parties: withoutAutoPartiesForVehicle(current.parties, clientId),
      }));
    },
    [],
  );

  const setInsuredVehicle = useCallback((clientId: string | null) => {
    setDraft((current) => ({
      ...current,
      insuredVehicleClientId: clientId,
      verifiedPolicy: null,
    }));
  }, []);

  const setVerifiedPolicy = useCallback(
    (verifiedPolicy: PolicyVerificationResponse | null) => {
      setDraft((current) => ({
        ...current,
        verifiedPolicy,
        parties: withAutoDriverParty(
          current.parties,
          verifiedPolicy,
          current.insuredVehicleClientId ?? current.vehicles[0]?.clientId ?? "",
          current.source,
        ),
      }));
    },
    [],
  );

  const setPolicyGateVerified = useCallback(
    (
      response: PolicyVerificationResponse,
      incidentDate: string,
      callerInfo?: { role: string; name: string; phone: string },
    ) => {
      setDraft((current) => {
        const vehicle0 = current.vehicles[0];
        const vClientId = vehicle0 ? vehicle0.clientId : createClientId();

        const updatedVehicle: AccidentVehicleDraft = {
          clientId: vClientId,
          lookupStatus: "found",
          verifiedPolicy: response,
          vehicleId: response.vehicle?.id ?? null,
          policyId: response.policy?.id ?? null,
          customerId: response.customer?.id ?? null,
          plateNumber:
            response.vehicle?.plateNumber ?? (vehicle0?.plateNumber || ""),
          make: response.vehicle?.make ?? (vehicle0?.make || ""),
          model: response.vehicle?.model ?? (vehicle0?.model || ""),
          year:
            response.vehicle?.year !== undefined &&
            response.vehicle?.year !== null
              ? String(response.vehicle.year)
              : vehicle0?.year || "",
          color: response.vehicle?.color ?? (vehicle0?.color || ""),
        };

        const updatedVehicles =
          current.vehicles.length > 0
            ? [updatedVehicle, ...current.vehicles.slice(1)]
            : [updatedVehicle];

        let nextParties = withAutoDriverParty(
          current.parties,
          response,
          vClientId,
          current.source,
        );

        if (callerInfo?.phone) {
          nextParties = nextParties.map((p) =>
            p.role === "DRIVER" && (!p.phone || p.autoCreated)
              ? { ...p, phone: callerInfo.phone }
              : p,
          );
        }

        return {
          ...current,
          incidentDate,
          // The reporter role is not the insured party, claimant, or vehicle role.
          callerRelationship: current.callerRelationship,
          verifiedPolicy: response,
          insuredVehicleClientId: vClientId,
          vehicles: updatedVehicles,
          parties: nextParties,
        };
      });
    },
    [],
  );

  const applyPreliminaryLookup = useCallback(
    (lookup: {
      source: AccidentIntakeSource;
      callerRelationship?: string | null;
      incidentDate: string;
      plateNumber: string;
      verifiedPolicy: PolicyVerificationResponse | null;
    }) => {
      setDraft((current) => {
        const policy = lookup.verifiedPolicy;
        const confirmedVehicle = policy?.vehicle;
        const [firstVehicle, ...restVehicles] = current.vehicles;
        const baseVehicle = firstVehicle ?? createEmptyVehicle();

        const vehicle: AccidentVehicleDraft = {
          ...baseVehicle,
          plateNumber:
            confirmedVehicle?.plateNumber ||
            lookup.plateNumber ||
            baseVehicle.plateNumber,
          make: confirmedVehicle?.make ?? baseVehicle.make,
          model: confirmedVehicle?.model ?? baseVehicle.model,
          year:
            confirmedVehicle?.year !== undefined &&
            confirmedVehicle?.year !== null
              ? String(confirmedVehicle.year)
              : baseVehicle.year,
          color: confirmedVehicle?.color ?? baseVehicle.color,
          vehicleId: confirmedVehicle?.id ?? null,
          policyId: policy?.policy.id ?? null,
          customerId: policy?.customer.id ?? null,
          lookupStatus: policy ? "found" : "idle",
          verifiedPolicy: policy,
        };

        return {
          ...current,
          source: lookup.source,
          callerRelationship:
            lookup.callerRelationship ?? current.callerRelationship,
          incidentDate: lookup.incidentDate || current.incidentDate,
          vehicles: [vehicle, ...restVehicles],
          insuredVehicleClientId: policy
            ? vehicle.clientId
            : current.insuredVehicleClientId,
          verifiedPolicy: policy,
          parties: withAutoDriverParty(
            current.parties,
            policy,
            vehicle.clientId,
            lookup.source,
          ),
        };
      });
    },
    [],
  );

  const addVehicle = useCallback(() => {
    const vehicle = createEmptyVehicle();
    setDraft((current) => ({
      ...current,
      vehicles: [...current.vehicles, vehicle],
    }));
    return vehicle.clientId;
  }, []);

  const updateVehicle = useCallback(
    (clientId: string, updates: AccidentVehicleDraftUpdates) => {
      setDraft((current) => {
        let plateChanged = false;

        const vehicles = current.vehicles.map((vehicle) => {
          if (vehicle.clientId !== clientId) return vehicle;

          const next = { ...vehicle, ...updates };
          // A successful lookup applies the canonical plate and its registry
          // identifiers in one atomic update. In that case the canonical plate
          // legitimately differs from what the officer typed, so the freshly
          // returned linkage must survive. Manual plate edits carry no
          // vehicleId and must still invalidate any previous linkage.
          const appliesLookupLinkage = updates.vehicleId !== undefined;
          if (
            updates.plateNumber !== undefined &&
            updates.plateNumber !== vehicle.plateNumber &&
            !appliesLookupLinkage
          ) {
            plateChanged = true;
            next.lookupStatus = "idle";
            next.verifiedPolicy = null;
            next.vehicleId = null;
            next.policyId = null;
            next.customerId = null;
            next.registryCustomer = null;
          }

          return next;
        });

        return {
          ...current,
          vehicles,
          parties: plateChanged
            ? withoutAutoPartiesForVehicle(current.parties, clientId)
            : current.parties,
        };
      });
    },
    [],
  );

  const removeVehicle = useCallback((clientId: string) => {
    setDraft((current) => {
      if (current.vehicles.length <= 1) {
        return current;
      }

      return {
        ...current,
        vehicles: current.vehicles.filter(
          (vehicle) => vehicle.clientId !== clientId,
        ),
        parties: withoutAutoPartiesForVehicle(current.parties, clientId),
      };
    });
  }, []);

  const addParty = useCallback((role?: AccidentPartyRole, vehicleClientId?: string) => {
    const partyClientId = createClientId();
    setDraft((current) => {
      // نبحث عن أول مركبة ما إلها سائق
      const vehicleWithoutDriver = current.vehicles.find(
        (vehicle) =>
          !current.parties.some(
            (party) =>
              party.role === "DRIVER" &&
              party.vehicleClientId === vehicle.clientId,
          ),
      );

      // إذا ما حددنا الدور، نضيف سائقًا للمركبة غير المرتبطة بسائق
      const targetRole =
        role ?? (vehicleWithoutDriver ? "DRIVER" : "THIRD_PARTY");

      const isDriver = targetRole === "DRIVER";
      const customer = current.verifiedPolicy?.customer;

      // نستخدم بيانات العميل المقترحة لأول سائق فقط
      const alreadyHasDriver = current.parties.some(
        (party) => party.role === "DRIVER",
      );

      const suggested =
        isDriver && !alreadyHasDriver && customer ? customer : null;

      // السائق يرتبط بالمركبة التي لا يوجد لها سائق
      const linkedVehicle = vehicleClientId === ""
        ? undefined
        : vehicleClientId
          ? current.vehicles.find((vehicle) => vehicle.clientId === vehicleClientId)
          : isDriver
            ? vehicleWithoutDriver
            : (current.vehicles.find(
                (vehicle) => vehicle.clientId === current.vehicles[1]?.clientId,
              ) ?? current.vehicles[0]);

      return {
        ...current,
        parties: [
          ...current.parties,
          {
            clientId: partyClientId,
            role: targetRole,
            fullName: suggested?.fullName ?? "",
            phone: suggested?.phone ?? "",
            nationalId: "",
            licenseNumber: "",
            vehicleClientId: linkedVehicle?.clientId ?? "",
          },
        ],
      };
    });
    return partyClientId;
  }, []);

  const addRegisteredParty = useCallback((vehicleClientId: string) => {
    const partyClientId = createClientId();
    setDraft((current) => {
      const vehicle = current.vehicles.find((item) => item.clientId === vehicleClientId);
      const customer = vehicle?.registryCustomer
        ?? (vehicle?.verifiedPolicy?.customer ? {
          customerId: vehicle.verifiedPolicy.customer.id,
          fullName: vehicle.verifiedPolicy.customer.fullName,
          phone: vehicle.verifiedPolicy.customer.phone,
          source: "POLICY_VERIFICATION" as const,
        } : vehicleClientId === current.insuredVehicleClientId && current.verifiedPolicy?.customer ? {
          customerId: current.verifiedPolicy.customer.id,
          fullName: current.verifiedPolicy.customer.fullName,
          phone: current.verifiedPolicy.customer.phone,
          source: "POLICY_VERIFICATION" as const,
        } : null);
      if (!customer || current.parties.some((party) => party.vehicleClientId === vehicleClientId && party.registryCustomerId === customer.customerId)) return current;
      return {
        ...current,
        parties: [...current.parties, {
          clientId: partyClientId, role: "OTHER", fullName: customer.fullName, phone: customer.phone,
          nationalId: "", licenseNumber: "", vehicleClientId,
          registryCustomerId: customer.customerId, registrySource: customer.source,
        }],
      };
    });
    return partyClientId;
  }, []);

  const updateParty = useCallback((clientId: string, updates: PartyUpdates) => {
    setDraft((current) => ({
      ...current,
      parties: current.parties.map((party) =>
        party.clientId === clientId ? { ...party, ...updates } : party,
      ),
    }));
  }, []);

  const removeParty = useCallback((clientId: string) => {
    setDraft((current) => ({
      ...current,
      parties: current.parties.filter((party) => party.clientId !== clientId),
    }));
  }, []);

  const addDamagedProperty = useCallback(() => {
    setDraft((current) => ({
      ...current,
      damagedProperties: [
        ...current.damagedProperties,
        createEmptyDamagedProperty(),
      ],
    }));
  }, []);

  const updateDamagedProperty = useCallback(
    (clientId: string, updates: AccidentDamagedPropertyDraftUpdates) => {
      setDraft((current) => ({
        ...current,
        damagedProperties: current.damagedProperties.map((property) =>
          property.clientId === clientId
            ? { ...property, ...updates }
            : property,
        ),
      }));
    },
    [],
  );

  const removeDamagedProperty = useCallback((clientId: string) => {
    setDraft((current) => ({
      ...current,
      damagedProperties: current.damagedProperties.filter(
        (property) => property.clientId !== clientId,
      ),
    }));
  }, []);

  const addEvidence = useCallback((file: File, type: AccidentEvidenceType) => {
    const evidence: AccidentEvidenceDraft = {
      clientId: createClientId(),
      type,
      file,
    };

    setDraft((current) => ({
      ...current,
      evidence: [...current.evidence, evidence],
    }));
  }, []);

  const removeEvidence = useCallback((clientId: string) => {
    setDraft((current) => ({
      ...current,
      evidence: current.evidence.filter((item) => item.clientId !== clientId),
    }));
  }, []);

  const goToPreviousStep = useCallback(() => {
    setCurrentStep((step) => (step > 1 ? ((step - 1) as IntakeStep) : step));
  }, []);

  const goToNextStep = useCallback(() => {
    setCurrentStep((step) => (step < 3 ? ((step + 1) as IntakeStep) : step));
  }, []);

  const restoreDraft = useCallback((savedDraft: AccidentIntakeDraft) => {
    setDraft(savedDraft);
  }, []);

  const resetDraft = useCallback(() => {
    setDraft(createInitialDraft());
    setCurrentStep(1);
  }, []);

  return {
    currentStep,
    draft,
    restoreDraft,
    resetDraft,
    updateDraft,
    updateLocation,
    setInsuredVehicle,
    setVerifiedPolicy,
    setPolicyGateVerified,
    beginVehicleLookup,
    setVehicleLookupResult,
    setVehicleLookupFailure,
    applyPreliminaryLookup,
    addVehicle,
    updateVehicle,
    removeVehicle,
    addParty,
    addRegisteredParty,
    updateParty,
    removeParty,
    addDamagedProperty,
    updateDamagedProperty,
    removeDamagedProperty,
    addEvidence,
    removeEvidence,
    goToPreviousStep,
    goToNextStep,
  };
}
