import type { AccidentIntakeDraft, AccidentPartyDraft } from "../types/accidents";

function isInsuredVehicle(
  vehicle: AccidentIntakeDraft["vehicles"][number] | undefined,
  vehicles: AccidentIntakeDraft["vehicles"],
): boolean {
  // Drafts created before a lookup may not carry an explicit role; the first
  // vehicle is the insured vehicle in the incident workflow.
  return vehicle?.role === "INSURED" || Boolean(vehicle && vehicles[0] && vehicle.clientId === vehicles[0].clientId);
}

export function isCompatibleReporter(
  party: AccidentPartyDraft,
  vehicles: AccidentIntakeDraft["vehicles"],
  capacity: AccidentIntakeDraft["reporterCapacity"],
): boolean {
  const vehicle = vehicles.find((item) => item.clientId === party.vehicleClientId);
  if (!capacity) return false;
  if (capacity === "EYEWITNESS") return party.role === "WITNESS";
  if (capacity === "DRIVER_AT_TIME") return party.role === "DRIVER" && isInsuredVehicle(vehicle, vehicles);
  if (capacity === "POLICYHOLDER") return (party.role === "POLICYHOLDER" || party.role === "AUTHORIZED_REPRESENTATIVE") && isInsuredVehicle(vehicle, vehicles);
  return (["THIRD_PARTY", "PASSENGER", "PEDESTRIAN", "OWNER"] as string[]).includes(party.role) && (party.role !== "OWNER" || vehicle?.role === "THIRD_PARTY" || vehicle?.role === "OTHER");
}

/** Explains the single-role backend constraint without mutating a party. */
export function reporterCompatibilityReason(
  party: AccidentPartyDraft,
  vehicles: AccidentIntakeDraft["vehicles"],
  capacity: AccidentIntakeDraft["reporterCapacity"],
  locale: "en" | "ar",
): string | null {
  if (!capacity || isCompatibleReporter(party, vehicles, capacity)) return null;
  const ar = locale === "ar";
  if (capacity === "POLICYHOLDER") return ar
    ? "صفة المبلّغ تتطلب حامل الوثيقة أو ممثلاً مفوضاً للمركبة المؤمّنة؛ هذا الشخص مسجل بدور مختلف."
    : "This capacity requires a policyholder or authorized representative for the insured vehicle; this person has a different recorded role.";
  if (capacity === "DRIVER_AT_TIME") return ar
    ? "صفة المبلّغ تتطلب سائق المركبة المؤمّنة وقت الحادث؛ هذا الشخص ليس مسجلاً بهذا الدور."
    : "This capacity requires the insured vehicle's driver at the time of the accident; this person is not recorded in that role.";
  if (capacity === "EYEWITNESS") return ar
    ? "صفة المبلّغ تتطلب شاهداً؛ هذا الشخص ليس مسجلاً كشاهد."
    : "This capacity requires a witness; this person is not recorded as a witness.";
  return ar
    ? "صفة المبلّغ تتطلب طرفاً آخر مشاركاً في الحادث؛ هذا الشخص ليس مسجلاً بدور متوافق."
    : "This capacity requires another party involved in the accident; this person is not recorded in a compatible role.";
}

export function reporterErrorMessage(code: string, locale: "en" | "ar") {
  const ar = code === "REPORTER_CAPACITY_MISMATCH"
    ? "صفة المبلّغ لا تتوافق مع دور الشخص المحدد. اختر شخصاً متوافقاً أو عدّل الدور."
    : "مرجع المبلّغ غير صالح أو لم يعد موجوداً. اختر المبلّغ مرة أخرى.";
  const en = code === "REPORTER_CAPACITY_MISMATCH"
    ? "The reporting capacity does not match the selected person's role. Select a compatible person or update their role."
    : "The reporter reference is invalid or no longer exists. Select the reporter again.";
  return locale === "ar" ? ar : en;
}
