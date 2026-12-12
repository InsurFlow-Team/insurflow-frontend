# Implementation Plan — Claim Registration Flow Fixes

**Build command:** `tsc -b && vite build` (run from `dashboard/`)  
**Type-check only:** `npx tsc --noEmit`  
**Tests:** `npx vitest run`  
**Key constraint:** `messages.ar.ts` is typed as `Record<MessageKey, string>` where `MessageKey = keyof typeof en`. Any key added to `en` **must** also appear in `ar` or the TypeScript build will fail with a missing-key error. Every step that touches `messages.en.ts` must also touch `messages.ar.ts` in the same step.

---

## Step 1 — C-01: Wire `useModalIntake` prop in App.tsx

**What:** In `App.tsx`, find the `<ClaimsList />` render (the route at `/claims`) and add the `useModalIntake={true}` prop.

Looking at the file: `<Route path="/claims" element={<ClaimsList />} />` on line ~56 — change to `<ClaimsList useModalIntake={true} />`.

**Files:**
- `src/App.tsx`

**Verify:** `npx tsc --noEmit` — no new type errors (ClaimsList already exports and accepts `ClaimsListProps.useModalIntake?: boolean`).

---

## Step 2 — i18n: Add all missing keys to messages.en.ts and messages.ar.ts

**What:** Append the following new keys inside the `en` object (before the closing `} as const`) in `messages.en.ts`, and add matching Arabic translations in `messages.ar.ts`. Both files must end with identical key sets.

Keys to add — derived from every hardcoded string found in the files being changed by this plan:

```
// Modal / footer
"claims.form.newClaimTitle"       — "Create New Claim"
"claims.form.requiredFieldsHint"  — "Required fields must be filled"
"claims.form.cancel"              — "Cancel"
"claims.form.createClaim"         — "Create Claim"

// FormSectionHeader
"claims.form.mapRequired"         — "Required"

// PreciseLocationSection toggle button + inner strings
"claims.form.mapToggleLabel"              — "Incident location on the map"
"claims.form.mapPickerHint"               — "Click on the map to set the exact incident location — the pin will appear on the dispatch map immediately after the claim is created."
"claims.form.locationSet"                 — "Incident location set: {lat}, {lng}"
"claims.form.locationNotSet"              — "No incident location set. Click the map below to pick a location."
"claims.form.coordinatesError"            — "Both latitude and longitude incident coordinates are required."

// ClaimIncidentSection labels/placeholders (section header already has subtitle key below)
"claims.form.incidentInfoTitle"           — "Incident Information"
"claims.form.incidentInfoSubtitle"        — "Details of the reported incident"
"claims.form.incidentTypeLabel"           — "Incident Type"
"claims.form.incidentTypePlaceholder"     — "Select incident type"
"claims.form.locationDescLabel"           — "Incident Location Description"
"claims.form.locationDescPlaceholder"     — "e.g. King Fahd Road, near..."
"claims.form.incidentDateLabel"           — "Incident Date"
"claims.form.incidentDateHint"            — "Date the incident occurred (cannot be in the future)"

// Incident type option labels (used by getIncidentTypeOptions)
"claims.form.incidentType.collision"      — "Collision"
"claims.form.incidentType.rearEnd"        — "Rear-End Collision"
"claims.form.incidentType.sideImpact"     — "Side Impact"
"claims.form.incidentType.parkingDamage"  — "Parking Damage"
"claims.form.incidentType.other"          — "Other"

// VerifiedPolicySummary
"claims.form.policyVerifiedBanner"        — "Customer and vehicle details verified from the insurance policy"
"claims.form.policyVerifiedSubtitle"      — "The following data comes from the policy management system and cannot be edited here."
"claims.form.policyInfoTitle"             — "Policy Information"
"claims.form.policyInfoSubtitle"          — "From the policy management system"
"claims.form.vehicleInfoTitle"            — "Vehicle Information"
"claims.form.vehicleInfoSubtitle"         — "From the vehicle registry"
"claims.form.customerInfoTitle"           — "Customer Information"
"claims.form.customerInfoSubtitle"        — "From the customer registry"
"claims.form.policyNumber"                — "Policy Number"
"claims.form.policyStatus"                — "Status"
"claims.form.policyStatus.active"         — "Active"
"claims.form.policyStatus.expired"        — "Expired"
"claims.form.policyStatus.cancelled"      — "Cancelled"
"claims.form.plateNumber"                 — "Plate Number"
"claims.form.makeModel"                   — "Make and Model"
"claims.form.year"                        — "Year"
"claims.form.color"                       — "Color"
"claims.form.customerName"                — "Full Name"
"claims.form.customerPhone"               — "Phone Number"

// ClaimIntakeBanner
"claims.form.intakeBannerTitle"           — "Create New Claim"
"claims.form.intakeBannerBody"            — "Customer and vehicle data were verified from the insurance policy and are shown for reference only. Record the incident details below."

// API error keys (used by getLocalizedApiErrorMessage — H-04)
"error.permissionDenied"                  — "You do not have permission to perform this action."
"error.serverUnreachable"                 — "Unable to connect to the server. Please try again."
"error.unknownError"                      — "Something went wrong. Please try again."

// Eligibility guard (MF-05)
"claims.form.policyNotEligible"           — "This policy is not eligible for a new claim."
```

**Arabic equivalents to add to messages.ar.ts** (same keys, Arabic values):

```
"claims.form.newClaimTitle"              — "إنشاء مطالبة جديدة"
"claims.form.requiredFieldsHint"         — "يجب ملء الحقول المطلوبة"
"claims.form.cancel"                     — "إلغاء"
"claims.form.createClaim"                — "إنشاء مطالبة"
"claims.form.mapRequired"                — "مطلوب"
"claims.form.mapToggleLabel"             — "موقع الحادث على الخريطة"
"claims.form.mapPickerHint"              — "انقر على الخريطة لتحديد موقع الحادث بالتحديد — سيظهر الدبوس على خريطة التوزيع مباشرة بعد إنشاء المطالبة."
"claims.form.locationSet"                — "موقع الحادث المحدد: {lat}, {lng}"
"claims.form.locationNotSet"             — "لم يتم تحديد موقع الحادث بعد. انقر على الخريطة أدناه لتحديد الموقع."
"claims.form.coordinatesError"           — "إحداثيات خط العرض وخط الطول للحادث مطلوبة."
"claims.form.incidentInfoTitle"          — "معلومات الحادث"
"claims.form.incidentInfoSubtitle"       — "تفاصيل الحادث المُبلغ عنه"
"claims.form.incidentTypeLabel"          — "نوع الحادث"
"claims.form.incidentTypePlaceholder"    — "اختر نوع الحادث"
"claims.form.locationDescLabel"          — "وصف موقع الحادث"
"claims.form.locationDescPlaceholder"    — "مثال: شارع الملك فهد، بالقرب من..."
"claims.form.incidentDateLabel"          — "تاريخ الحادث"
"claims.form.incidentDateHint"           — "تاريخ وقوع الحادث (لا يمكن أن يكون في المستقبل)"
"claims.form.incidentType.collision"     — "تصادم"
"claims.form.incidentType.rearEnd"       — "صدم من الخلف"
"claims.form.incidentType.sideImpact"    — "صدم جانبي"
"claims.form.incidentType.parkingDamage" — "أضرار أثناء الاصطفاف"
"claims.form.incidentType.other"         — "أخرى"
"claims.form.policyVerifiedBanner"       — "تم التحقق من بيانات العميل والمركبة من وثيقة التأمين"
"claims.form.policyVerifiedSubtitle"     — "البيانات التالية موثقة من نظام البوليصات ولا يمكن تعديلها هنا."
"claims.form.policyInfoTitle"            — "معلومات البوليصة"
"claims.form.policyInfoSubtitle"         — "من نظام إدارة البوليصات"
"claims.form.vehicleInfoTitle"           — "معلومات المركبة"
"claims.form.vehicleInfoSubtitle"        — "من سجل المركبات"
"claims.form.customerInfoTitle"          — "معلومات العميل"
"claims.form.customerInfoSubtitle"       — "من سجل العملاء"
"claims.form.policyNumber"               — "رقم البوليصة"
"claims.form.policyStatus"               — "الحالة"
"claims.form.policyStatus.active"        — "فعّالة"
"claims.form.policyStatus.expired"       — "منتهية"
"claims.form.policyStatus.cancelled"     — "ملغاة"
"claims.form.plateNumber"                — "رقم اللوحة"
"claims.form.makeModel"                  — "الصانع والموديل"
"claims.form.year"                       — "السنة"
"claims.form.color"                      — "اللون"
"claims.form.customerName"               — "الاسم الكامل"
"claims.form.customerPhone"              — "رقم الهاتف"
"claims.form.intakeBannerTitle"          — "إنشاء مطالبة جديدة"
"claims.form.intakeBannerBody"           — "بيانات العميل والمركبة تم التحقق منها من وثيقة التأمين وهي للعرض فقط. سجّل بيانات الحادث أدناه."
"error.permissionDenied"                 — "ليس لديك صلاحية لتنفيذ هذا الإجراء."
"error.serverUnreachable"                — "تعذر الاتصال بالخادم. يرجى المحاولة مجدداً."
"error.unknownError"                     — "حدث خطأ ما. يرجى المحاولة مجدداً."
"claims.form.policyNotEligible"          — "هذه البوليصة غير مؤهلة لفتح مطالبة جديدة."
```

> **Type-safety rule:** `MessageKey` is derived as `keyof typeof en`. After editing, every key in `en` and every key in `ar` must match exactly. The build (step below) is the definitive check.

**Files:**
- `src/i18n/messages.en.ts`
- `src/i18n/messages.ar.ts`

**Verify:** `npx tsc --noEmit` — zero errors. Specifically, TypeScript must not complain that `ar` is missing any key or has an extra key.

---

## Step 3 — C-02: Replace hardcoded modal title in AddClaimModal.tsx

**What:** In `AddClaimModal.tsx`, the `Modal` is rendered with `title="Create New Claim"`. Replace that string literal with `t("claims.form.newClaimTitle")`. The `useTranslation` import and `const { t }` are already present in the file — no new import needed.

**Files:**
- `src/components/ui/AddClaimModal.tsx`

**Verify:** `npx tsc --noEmit` — no errors. Visually confirm the modal title changes language when switching locale.

---

## Step 4 — C-04: Localize AddClaimModalFooter.tsx

**What:** `AddClaimModalFooter.tsx` has no `useTranslation` usage. Add the import `import { useTranslation } from "../../i18n/context";`, destructure `const { t }` inside the component, then replace:
- `"* Required fields must be filled"` → `` `* ${t("claims.form.requiredFieldsHint")}` `` (keep the `<span className="text-danger">*</span>` element as-is; replace only the trailing text node)
- Button text `"Cancel"` → `{t("claims.form.cancel")}`
- Button text `"Create Claim"` → `{t("claims.form.createClaim")}`

**Files:**
- `src/components/ui/AddClaimModalFooter.tsx`

**Verify:** `npx tsc --noEmit` — no errors.

---

## Step 5 — H-01: Localize "* Required" in FormSectionHeader.tsx

**What:** `FormSectionHeader.tsx` renders `<span className="ml-auto text-xs text-danger">* Required</span>`. Add `import { useTranslation } from "../../i18n/context";` and `const { t } = useTranslation();` inside the component, then replace `* Required` with `` * ${t("claims.form.mapRequired")} ``.

The surrounding JSX is a `<span>`, so the replacement becomes:
```tsx
<span className="ml-auto text-xs text-danger">* {t("claims.form.mapRequired")}</span>
```

**Files:**
- `src/components/claim-form/FormSectionHeader.tsx`

**Verify:** `npx tsc --noEmit` — no errors.

---

## Step 6 — H-02: Localize all hardcoded strings in PreciseLocationSection.tsx

**What:** `PreciseLocationSection.tsx` contains several Arabic/English hardcoded strings. Add `import { useTranslation } from "../../i18n/context";` and `const { t } = useTranslation();`, then replace each hardcoded string:

| Current hardcoded value | Replacement |
|---|---|
| `"موقع الحادث على الخريطة"` (toggle button span) | `{t("claims.form.mapToggleLabel")}` |
| `"* Required"` (span next to toggle) | `* {t("claims.form.mapRequired")}` |
| `"انقر على الخريطة لتحديد موقع الحادث..."` (hint paragraph) | `{t("claims.form.mapPickerHint")}` |
| `"موقع الحادث المحدد: {position[0].toFixed(5)}, {position[1].toFixed(5)}"` | `{t("claims.form.locationSet", { lat: position[0].toFixed(5), lng: position[1].toFixed(5) })}` |
| `"لم يتم تحديد موقع الحادث بعد. انقر على الخريطة أدناه لتحديد الموقع."` | `{t("claims.form.locationNotSet")}` |
| `"Both latitude and longitude incident coordinates are required."` (fallback in error div) | `{t("claims.form.coordinatesError")}` |

**Files:**
- `src/components/claim-form/PreciseLocationSection.tsx`

**Verify:** `npx tsc --noEmit` — no errors.

---

## Step 7 — H-03: Convert INCIDENT_TYPE_OPTIONS to a function in claimFormConstants.ts; update ClaimIncidentSection.tsx

**What:** `INCIDENT_TYPE_OPTIONS` is a static array with English-only labels. It needs to be locale-aware.

**In `claimFormConstants.ts`:**
1. Add a type import for the `t` function: `import type { I18nContextValue } from "../../i18n/context";` (the type is `I18nContextValue["t"]`).
2. Keep `INCIDENT_TYPE_OPTIONS` as-is for any callers that don't have `t` yet (backward-compatible), **or** remove it and replace all usages — since the only consumer is `ClaimIncidentSection.tsx`, removal is cleaner.
3. Export a new function:
```ts
export function getIncidentTypeOptions(t: I18nContextValue["t"]): Array<{ value: string; label: string }> {
  return [
    { value: "COLLISION",          label: t("claims.form.incidentType.collision") },
    { value: "REAR_END_COLLISION",  label: t("claims.form.incidentType.rearEnd") },
    { value: "SIDE_IMPACT",         label: t("claims.form.incidentType.sideImpact") },
    { value: "PARKING_DAMAGE",      label: t("claims.form.incidentType.parkingDamage") },
    { value: "OTHER",               label: t("claims.form.incidentType.other") },
  ];
}
```
4. Remove (or leave deprecated) `INCIDENT_TYPE_OPTIONS`.

**In `ClaimIncidentSection.tsx`:**
1. Add `import { useTranslation } from "../../i18n/context";`.
2. Remove the `INCIDENT_TYPE_OPTIONS` import, add `getIncidentTypeOptions` import.
3. Inside the component, add `const { t } = useTranslation();` and compute `const incidentTypeOptions = getIncidentTypeOptions(t);`.
4. While doing this, also replace the three hardcoded Arabic label strings in this component (see step H-05/H-06 below — do them here to avoid a second pass):
   - `title="معلومات الحادث"` → `title={t("claims.form.incidentInfoTitle")}`
   - `subtitle="تفاصيل الحادث المُبلغ عنه"` → `subtitle={t("claims.form.incidentInfoSubtitle")}`
   - `label="نوع الحادث"` → `label={t("claims.form.incidentTypeLabel")}`
   - `placeholder="اختر نوع الحادث"` → `placeholder={t("claims.form.incidentTypePlaceholder")}`
   - `label="وصف موقع الحادث"` → `label={t("claims.form.locationDescLabel")}`
   - `placeholder="مثال: شارع الملك فهد..."` → `placeholder={t("claims.form.locationDescPlaceholder")}`
   - `label="تاريخ الحادث"` → `label={t("claims.form.incidentDateLabel")}`
   - date hint paragraph `"تاريخ وقوع الحادث..."` → `{t("claims.form.incidentDateHint")}`
5. Pass `options={incidentTypeOptions}` to `<Select>`.

> **Note on INCIDENT_TYPE_OPTIONS removal:** Search for any other importer before deleting it. Run `grep -r "INCIDENT_TYPE_OPTIONS"` before the deletion; if only `ClaimIncidentSection` uses it, delete the constant entirely.

**Files:**
- `src/components/claim-form/claimFormConstants.ts`
- `src/components/claim-form/ClaimIncidentSection.tsx`

**Verify:** `npx tsc --noEmit` — no errors.

---

## Step 8 — H-04: Add getLocalizedApiErrorMessage to api/client.ts; use it in AddClaimModal.tsx

**What:** The existing `getApiErrorMessage` returns hardcoded English strings. Add a localized wrapper.

**In `api/client.ts`:**
Add a new exported function (does not change `getApiErrorMessage`, which is used elsewhere):
```ts
import type { I18nContextValue } from "../i18n/context";

export function getLocalizedApiErrorMessage(
  error: unknown,
  t: I18nContextValue["t"],
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (error.response?.status === 403) {
      return (
        error.response.data?.message ?? t("error.permissionDenied")
      );
    }

    const data = error.response?.data;
    const details = (data?.errors ?? [])
      .map((e) => e.reason ?? e.details ?? e.code)
      .filter((detail): detail is string => Boolean(detail));

    if (details.length) {
      const joined = details.join(" | ");
      if (data?.message && joined !== data.message) {
        return `${data.message}: ${joined}`;
      }
      return data?.message ?? joined;
    }

    return data?.message ?? t("error.serverUnreachable");
  }

  return t("error.unknownError");
}
```

**In `AddClaimModal.tsx`:**
1. Add `getLocalizedApiErrorMessage` to the import from `../../api/client` (keep `getApiErrorMessage` import if other places in the same file use it; they don't — so replace it).
2. In the `catch` block, change:
   ```ts
   setSubmitError(getApiErrorMessage(createError));
   ```
   to:
   ```ts
   setSubmitError(getLocalizedApiErrorMessage(createError, t));
   ```

**Files:**
- `src/api/client.ts`
- `src/components/ui/AddClaimModal.tsx`

**Verify:** `npx tsc --noEmit` — no errors.

---

## Step 9 — H-05/H-06: Localize VerifiedPolicySummary.tsx, ClaimIntakeBanner.tsx

(ClaimIncidentSection is handled in Step 7.)

### VerifiedPolicySummary.tsx

Add `import { useTranslation } from "../../i18n/context";` and `const { t } = useTranslation();`. Replace every hardcoded string:

| Hardcoded | Key |
|---|---|
| `"تم التحقق من بيانات العميل والمركبة من وثيقة التأمين"` (p.font-medium) | `t("claims.form.policyVerifiedBanner")` |
| `"البيانات التالية موثقة من نظام البوليصات..."` (p.text-xs) | `t("claims.form.policyVerifiedSubtitle")` |
| `title="معلومات البوليصة"` (FormSectionHeader) | `title={t("claims.form.policyInfoTitle")}` |
| `subtitle="من نظام إدارة البوليصات"` | `subtitle={t("claims.form.policyInfoSubtitle")}` |
| `title="معلومات المركبة"` | `title={t("claims.form.vehicleInfoTitle")}` |
| `subtitle="من سجل المركبات"` | `subtitle={t("claims.form.vehicleInfoSubtitle")}` |
| `title="معلومات العميل"` | `title={t("claims.form.customerInfoTitle")}` |
| `subtitle="من سجل العملاء"` | `subtitle={t("claims.form.customerInfoSubtitle")}` |
| `label="رقم البوليصة"` (InfoRow) | `label={t("claims.form.policyNumber")}` |
| `label="الحالة"` | `label={t("claims.form.policyStatus")}` |
| Inline policy status ternary: `"فعّالة"` / `"منتهية"` / `"ملغاة"` | `t("claims.form.policyStatus.active")` / `t("claims.form.policyStatus.expired")` / `t("claims.form.policyStatus.cancelled")` |
| `label="رقم اللوحة"` | `label={t("claims.form.plateNumber")}` |
| `label="الصانع والموديل"` | `label={t("claims.form.makeModel")}` |
| `label="السنة"` | `label={t("claims.form.year")}` |
| `label="اللون"` | `label={t("claims.form.color")}` |
| `label="الاسم الكامل"` | `label={t("claims.form.customerName")}` |
| `label="رقم الهاتف"` | `label={t("claims.form.customerPhone")}` |

### ClaimIntakeBanner.tsx

Add `import { useTranslation } from "../../i18n/context";` and `const { t } = useTranslation();`. Replace:
- `"إنشاء مطالبة جديدة"` → `{t("claims.form.intakeBannerTitle")}`
- `"بيانات العميل والمركبة تم التحقق منها..."` → `{t("claims.form.intakeBannerBody")}`

**Files:**
- `src/components/claim-form/VerifiedPolicySummary.tsx`
- `src/components/claim-form/ClaimIntakeBanner.tsx`

**Verify:** `npx tsc --noEmit` — no errors.

---

## Step 10 — M-05: Disable map clicks when disabled=true in LocationMapPicker.tsx

**What:** `MapEventsHandler` does not receive or check the `disabled` prop. When the form is submitting, map clicks should be ignored.

1. Add `disabled` to `MapEventsHandler`'s props interface:
```ts
function MapEventsHandler({
  onSelect,
  centerPosition,
  disabled,
}: {
  onSelect: (lat: number, lng: number) => void;
  centerPosition: [number, number] | null;
  disabled: boolean;
}) {
```
2. Inside the `useMapEvents` click handler, guard with:
```ts
click(e) {
  if (disabled) return;
  onSelect(e.latlng.lat, e.latlng.lng);
},
```
3. Pass `disabled={disabled}` from `LocationMapPicker` to `MapEventsHandler`:
```tsx
<MapEventsHandler onSelect={onSelect} centerPosition={selected} disabled={disabled} />
```

The `disabled` prop on `LocationMapPicker` already defaults to `false` and `PreciseLocationSection` already passes `disabled={disabled}`, so no other call sites need changing.

**Files:**
- `src/components/claim-form/LocationMapPicker.tsx`

**Verify:** `npx tsc --noEmit` — no errors.

---

## Step 11 — MF-05: Block submission when policy is not eligible; surface eligibilityHint

**What:** `PolicyVerificationResponse` already has `isEligible: boolean` and `eligibilityHint?: string`. The `handleSubmit` function in `AddClaimModal.tsx` currently checks only for `verifiedPolicy?.policy.id`. Add an eligibility gate immediately after (or before) that check.

**In `AddClaimModal.tsx`**, inside `handleSubmit`, after the existing `if (!verifiedPolicy?.policy.id)` guard, add:

```ts
if (verifiedPolicy.isEligible === false) {
  setSubmitError(
    verifiedPolicy.eligibilityHint ?? t("claims.form.policyNotEligible")
  );
  return;
}
```

Place it **after** the `policy.id` check so we know `verifiedPolicy` is non-null at that point.

> **Dependency:** Step 2 must be done first (key `claims.form.policyNotEligible` must exist in `messages.en.ts`).

**Files:**
- `src/components/ui/AddClaimModal.tsx`

**Verify:** `npx tsc --noEmit` — no errors. Manually verify by passing a `verifiedPolicy` with `isEligible: false` and `eligibilityHint: "Policy expired on incident date"` — the submit button should not proceed and the error banner should show that hint.

---

## Final verification

After all steps are complete:

```
cd e:\Masar\MVP\claims-management\dashboard
npx tsc --noEmit
npm run build
npx vitest run
```

All three commands must succeed with no type errors, no build errors, and no failing tests.
