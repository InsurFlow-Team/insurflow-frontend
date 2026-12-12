# Claim Registration Flow — Audit Report

**Date:** 2025-07  
**Investigator:** Kiro (read-only investigation)  
**Scope:** Full user journey for registering a new claim/incident from entry point to successful submission, including all UI, validation, API, i18n, and integration concerns.

---

## Summary

The claim-registration flow in this codebase has **two parallel entry paths** that the investigation must distinguish:

| Path | Entry | Description |
|---|---|---|
| **A — Modal Intake** | `/claims` → "Add Claim" button (only when `useModalIntake=true`) | Two-step modal: (1) `PolicyVerificationModal`, then (2) `AddClaimModal` |
| **B — V3 Wizard** | `/claims` → "Add Claim" button (default, `useModalIntake=false`) | Full-page `V3AccidentIntakeWizard` at `/claims/intake-v3` |
| **C — Incident-first** | `/incidents/:id` → "Open Claim" | `IncidentClaimNew` page, reads incident + coverage suggestions |

**Path A (the modal)** is the main subject of this audit and is currently **disabled by default** (`useModalIntake` defaults to `false` and no call site in `App.tsx` passes `true`). Despite that, the modal and its sub-components contain several bugs and i18n gaps.  
**Path B (V3 Wizard)** is the live default; it is a separate large component that is not the subject of this audit.  
**Path C (Incident-first)** exists as a newer capability behind a feature flag (`VITE_INCIDENT_CLAIM_SUBMISSION`).

**Critical finding:** The main "Add Claim" button on the claims list page always routes to the V3 wizard; `AddClaimModal` is effectively unreachable in the current production build.

---

## Flow Walkthrough (Modal Path A — `useModalIntake=true`)

### Step 1 — Policy Verification (`PolicyVerificationModal`)
- User opens the modal; inputs policy number and/or plate number, optionally incident date.
- `usePolicyVerification` calls `verifyPolicy` → `POST /api/v1/policies/verify`.
- On success the response (`PolicyVerificationResponse`) is stored in `useClaimIntake.verifiedPolicy`.
- On error, one of eight Arabic error codes is mapped to a human-readable string in `PolicyVerificationModal.getErrorMessage()`.
- The modal transitions to `VerifiedPolicyResult`, which shows a summary and a "Continue" button.
- Continuing calls `handlePolicyVerified`, which closes the verification modal and opens `AddClaimModal`.

### Step 2 — Claim Form (`AddClaimModal`)
1. `ClaimIntakeBanner` — static informational banner.
2. `VerifiedPolicySummary` — read-only display of policy/vehicle/customer from the verification response. Labels are hard-coded Arabic strings (not from i18n).
3. `ClaimIncidentSection` — three editable fields: Incident Type (select), Location Description (text), Incident Date (date).
4. `PreciseLocationSection` — collapsible map picker; writes `latitude`/`longitude` as strings into the form.
5. Error display (`submitError`) + `AddClaimModalFooter` with Cancel and "Create Claim" buttons.

### Step 3 — Submission (`useClaimIntake.handleCreate`)
1. `toCreateClaimRequest(draft)` converts string coordinates to numbers, strips all legacy fields.
2. `createClaim(request)` → `POST /api/v1/claims`.
3. On success: `toast("success", ...)`, `options.onCreated?.()` (triggers list refresh), `navigate(/claims/:id)`.
4. On error: the promise rejects; `AddClaimModal.handleSubmit` catches and shows `submitError` via `getApiErrorMessage`.

### Step 4 — Post-submission Navigation
- User is navigated to `/claims/:id` (the claim detail page).
- No separate TrackClaim page is shown at this point; the tracking page (`/track/:token`) is a public customer-facing page unrelated to the officer intake flow.

---

## Bugs Found

### 🔴 Critical

#### C-01 — `AddClaimModal` is permanently unreachable in production
- **File:** `src/pages/ClaimsList.tsx` line 26 (`useModalIntake = false`), `src/App.tsx` line 54 (`<ClaimsList />` with no props).
- **Description:** `ClaimsList` defaults `useModalIntake` to `false`, so the "Add Claim" button always calls `navigate(getDefaultFnolEntryRoute())` → `/claims/intake-v3`. The modal path and all its bugs below are dead code at runtime.
- **Impact:** Every bug in `AddClaimModal`, `PolicyVerificationModal`, and their sub-components is unreachable, but the components will ship and may be re-enabled unexpectedly.

#### C-02 — Modal title is a hardcoded English string
- **File:** `src/components/ui/AddClaimModal.tsx` line 108.
- **Code:** `<Modal ... title="Create New Claim">`
- **Description:** The modal title is hardcoded English; it is not passed through `t()` and has no Arabic translation key.
- **Impact:** If the modal is re-enabled in an Arabic-locale session, the title shows English.

#### C-03 — All validation error messages in `validation.ts` are English
- **File:** `src/utils/validation.ts` lines 3, 14, 30, 39, 49, 61, 69, 80, 102, 113, 136, 140, 144.
- **Description:** Every return string in `validateRequired`, `validateIncidentType`, `validateCoordinate`, etc. is English (e.g. `"This field is required"`, `"Latitude must be between -90 and 90"`). These bubble up into inline form errors visible to the user.
- **Impact:** Arabic-locale users see English validation messages in every field that fails validation.

#### C-04 — `AddClaimModalFooter` buttons and required-fields text are hardcoded English
- **File:** `src/components/ui/AddClaimModalFooter.tsx` lines 17–35.
- **Code:** `"* Required fields must be filled"`, `"Cancel"`, `"Create Claim"` — all literal strings, no `t()` calls.
- **Impact:** Complete English UI in the footer for Arabic users.

---

### 🟠 High

#### H-01 — `FormSectionHeader` hardcodes `"* Required"` in English
- **File:** `src/components/claim-form/FormSectionHeader.tsx` line 19.
- **Code:** `{!subtitle && <span className="ml-auto text-xs text-danger">* Required</span>}`
- **Description:** The `FormSectionHeader` is used by the claim incident section and location section. When it has no subtitle, it displays "* Required" in English.
- **Impact:** Visible English label on every required section header in an Arabic session.

#### H-02 — `PreciseLocationSection` has two hardcoded English strings
- **File:** `src/components/claim-form/PreciseLocationSection.tsx` lines 56 and 119.
- **Code (1):** `<span className="text-xs text-danger ml-1">* Required</span>` on the map toggle button.
- **Code (2):** Fallback coordinate error: `"Both latitude and longitude incident coordinates are required."` shown when `errors.latitude` and `errors.longitude` are both undefined but `hasCoordinatesError` is true.
- **Impact:** English strings visible to Arabic users; the fallback error message in particular may appear during the happy path if the validation state is inconsistent.

#### H-03 — `INCIDENT_TYPE_OPTIONS` labels are English
- **File:** `src/components/claim-form/claimFormConstants.ts` lines 23–27.
- **Code:** `{ value: "COLLISION", label: "Collision" }`, `"Rear-End Collision"`, `"Side Impact"`, `"Parking Damage"`, `"Other"`.
- **Description:** These labels are rendered directly in the `<Select>` dropdown for incident type. Arabic translations exist in `messages.ar.ts` (`intake.incidentTypes.*`) but are not used here.
- **Impact:** The incident type dropdown shows English labels regardless of locale.

#### H-04 — `api/client.ts` fallback error messages are English
- **File:** `src/api/client.ts` lines 73, 91, 95.
- **Code:**
  - `"You do not have permission to perform this action."` (403)
  - `"Unable to connect to the server. Please try again."` (network/unknown)
  - `"Something went wrong. Please try again."` (non-Axios errors)
- **Description:** `getApiErrorMessage` is called on submission errors and displayed in `submitError` inside `AddClaimModal`. All fallbacks are English.
- **Impact:** Arabic users see English error text when the API returns a 403 or the server is unreachable.

#### H-05 — `VerifiedPolicySummary` labels are hard-coded Arabic strings not from i18n
- **File:** `src/components/claim-form/VerifiedPolicySummary.tsx` lines 21, 25, 32–35, 42–46, 52–53.
- **Code:** `"تم التحقق من بيانات العميل..."`, `"رقم البوليصة"`, `"الحالة"`, `"رقم اللوحة"`, `"الاسم الكامل"`, etc.
- **Description:** These are correct for Arabic, but are not keys from the `messages.ar.ts` i18n system, so they cannot be switched to English when the user changes locale.
- **Impact:** The verified policy summary will remain in Arabic even if the user switches to English locale, breaking locale consistency.

#### H-06 — `ClaimIntakeBanner` and `ClaimIncidentSection` section headers are hard-coded Arabic
- **Files:** `src/components/claim-form/ClaimIntakeBanner.tsx` lines 8–12; `src/components/claim-form/ClaimIncidentSection.tsx` lines 14–16.
- **Code:**
  - `"إنشاء مطالبة جديدة"`, `"بيانات العميل والمركبة تم التحقق منها..."` (banner)
  - `"معلومات الحادث"`, `"تفاصيل الحادث المُبلغ عنه"` (section header)
  - `"نوع الحادث"`, `"وصف موقع الحادث"`, `"تاريخ الحادث"` (field labels)
  - `"اختر نوع الحادث"`, `"مثال: شارع الملك فهد..."` (placeholders)
  - `"تاريخ وقوع الحادث (لا يمكن أن يكون في المستقبل)"` (helper text)
- **Impact:** Same as H-05 — locale switching breaks the layout.

#### H-07 — No date validation beyond `max` attribute; past-date edge case
- **File:** `src/components/claim-form/ClaimIncidentSection.tsx` line 22 (`max={new Date().toISOString().split("T")[0]}`), `src/utils/validation.ts` line 43 (`validateRequired`).
- **Description:** The incident date field only validates that the value is non-empty (`validateRequired`). The HTML `max` attribute prevents future dates in browsers that respect it, but there is no validator checking whether the date is a valid calendar date, nor any lower bound (a user could submit `0001-01-01`). The backend should reject this, but the front-end gives no feedback until a server round-trip.
- **Impact:** Silent submission of implausible dates; the user gets an English error from the API rather than an inline front-end validation message.

#### H-08 — Stale `reset()` reference in `useEffect` may suppress resets
- **File:** `src/hooks/useForm.ts` line 48, `src/components/ui/AddClaimModal.tsx` line 50.
- **Description:** `useForm.reset` is wrapped in `useCallback` with `[initialValues]` as the dependency. Because `initialValues` is `INITIAL_FORM_STATE` (a module-level constant object), the reference is stable — this is benign here. However, `AddClaimModal`'s `useEffect([isOpen, reset])` runs `reset()` when the modal closes. If `reset` ever becomes unstable (e.g. if `initialValues` is passed as a prop), the effect would not include it as a dependency, causing a stale closure. This is a latent fragility, not a current bug.

---

### 🟡 Medium

#### M-01 — `PolicyVerificationModal`: no validation feedback on empty submit
- **File:** `src/components/ui/PolicyVerificationModal.tsx` line 32.
- **Code:** `if (!policyNumber.trim() && !plateNumber.trim()) { return; }` — silent return.
- **Description:** If the user clicks "Verify" with both fields empty, `handleSubmit` returns silently. The button's `disabled` state (`canSubmit`) should prevent this, but if it is bypassed (e.g. via Enter key), there is no user-visible feedback.
- **Impact:** User may be confused about why nothing happens.

#### M-02 — `useEffect` reset dependency omits `reset` (eslint-disable suppresses warning)
- **File:** `src/components/ui/PolicyVerificationModal.tsx` line 44.
- **Code:** `// eslint-disable-next-line react-hooks/exhaustive-deps` to suppress the missing `reset` dependency.
- **Description:** The `reset` function from `usePolicyVerification` is called inside the effect but excluded from the dependency array. If `reset` is ever recreated (the hook currently re-creates it on every call, which means this effect fires unnecessarily on every render), the effect is stale.
- **Impact:** Potential stale closure on `reset`; in practice the hook always recreates `reset` as a new function, so the effect only runs correctly when `isOpen` changes — but only by accident.

#### M-03 — Submitting closes the modal on success but does NOT clear `verifiedPolicy` in `useClaimIntake`
- **File:** `src/hooks/useClaimIntake.ts`.
- **Description:** After `handleCreate` succeeds and navigates to `/claims/:id`, `setVerifiedPolicy` is never called with `null`. If the user navigates back to the claims list and opens the policy verification modal again, `verifiedPolicy` from the last session is still set in `useClaimIntake` state, so `isCreateModalOpen` could open with stale data until `closeCreate` is called and the modal's internal `useEffect` resets it.
- **Impact:** Low risk in practice because navigation re-mounts the page component, but the hook state is not explicitly cleaned.

#### M-04 — `PreciseLocationSection` renders hidden `<input>` fields with `aria-hidden="true"` but they are inside the form and can receive focus
- **File:** `src/components/claim-form/PreciseLocationSection.tsx` lines 86–100.
- **Code:** Two hidden `<input>` fields (`sr-only` + `aria-hidden="true"`) hold the lat/lng values.
- **Description:** `aria-hidden="true"` does not remove an element from tab order. These fields are `sr-only` (visually hidden) but still focusable. Screen-reader users tabbing through the form will land on unlabeled inputs, then hear nothing.
- **Impact:** Accessibility regression for screen-reader users.

#### M-05 — `LocationMapPicker`: map marker is draggable but `disabled` prop does not fully disable click events
- **File:** `src/components/claim-form/LocationMapPicker.tsx` lines 37–44.
- **Description:** `MapEventsHandler` registers a `click` event on the map unconditionally; the `disabled` prop is only used to control `draggable` on the `Marker`. When `disabled=true` (during form submission), clicking the map still calls `onSelect` and updates coordinates.
- **Impact:** Coordinates can change after the user clicks Submit (while `isSubmitting=true`), so the value submitted to the API may not match what the user confirmed. This is a race between the click event and the in-flight request.

#### M-06 — `useClaimIntake.handleCreate` throws a plain `Error` with an Arabic string when `policyId` is missing
- **File:** `src/hooks/useClaimIntake.ts` line 34.
- **Code:** `throw new Error("لم يتم التحقق من البوليصة. أعد التحقق منها قبل إنشاء المطالبة.")`
- **Description:** This Arabic error string is thrown as a raw `Error.message`. It reaches `AddClaimModal.handleSubmit`'s catch, is passed to `getApiErrorMessage`, which checks `axios.isAxiosError` and falls through to the final `"Something went wrong."` English fallback, **discarding the Arabic message**.
- **Impact:** When this guard fires, the user sees the English fallback `"Something went wrong. Please try again."` instead of the Arabic explanation. The `AddClaimModal` also has its own guard (`t("claimInfo.policyVerificationError")`) that runs first, so this case is redundant and unreachable in normal flow — but if the hook is ever used without the modal's guard, the error is silently swallowed into English.

#### M-07 — Duplicate submission guard in `IncidentClaimNew` does not reset `locked.current` on success
- **File:** `src/pages/IncidentClaimNew.tsx`.
- **Description:** `locked.current = true` is set before the submit call. On success, the component sets `success` state, which causes a full re-render of the success view — but `locked.current` is never reset to `false`. This is harmless in the happy path (the form is replaced by the success screen) but means if the user navigates back or the success state is cleared, the submit button becomes permanently non-functional without remounting.
- **Impact:** Low risk in current UX (success view replaces the form), but a latent bug if the flow is modified.

#### M-08 — `IncidentClaimNew` submission is gated behind `VITE_INCIDENT_CLAIM_SUBMISSION === "true"` env flag
- **File:** `src/pages/IncidentClaimNew.tsx` line ~43.
- **Description:** The "Open Claim" button is disabled unless `import.meta.env.VITE_INCIDENT_CLAIM_SUBMISSION === "true"`. If this env variable is not set, the page renders the full selection UI but the button is permanently disabled with an English message: `"Claim submission is disabled in this build."` This is intentional feature-flagging, but it means the incident-first path is non-functional in builds where the flag is absent.
- **Impact:** Potential operator confusion; the page appears complete but does nothing.

---

### 🔵 Low

#### L-01 — `modal title "Create New Claim"` is in English (also listed as C-02) — no `dir="rtl"` on the modal
- **File:** `src/components/ui/Modal.tsx` — the modal panel has no `dir` attribute; it inherits from the page.
- **Description:** The `AddClaimModal` is used in the RTL dashboard but `Modal` does not enforce `dir="rtl"`. The form's layout may rely on CSS logical properties (`start`/`end`) correctly, but explicit `dir` on the dialog panel is best practice for `role="dialog"` elements.

#### L-02 — `PreciseLocationSection` map toggle button has no `aria-expanded` attribute
- **File:** `src/components/claim-form/PreciseLocationSection.tsx` line 49–57.
- **Description:** The collapsible map section uses a `<button>` to toggle `open`, but there is no `aria-expanded={open}` on the button and no `aria-controls` pointing to the collapsible region.
- **Impact:** Screen readers cannot determine whether the section is open or closed.

#### L-03 — `ClaimIncidentSection` inputs have no `id`/`htmlFor` association via `FormField`
- **File:** `src/components/claim-form/ClaimIncidentSection.tsx` lines 14–47.
- **Description:** `FormField` renders a `<label>` but unless it passes an `htmlFor` tied to the input's `id`, the label click/association may not work. This depends on `FormField`'s implementation — not examined, but worth verifying.

#### L-04 — No loading skeleton or spinner shown in `PolicyVerificationModal` during the "verifying" state for the input fields
- **File:** `src/components/ui/PolicyVerificationModal.tsx`, `src/components/ui/policy/PolicyVerificationForm.tsx`.
- **Description:** The `verifying` state is passed to `PolicyVerificationForm` which presumably disables the form, but no spinner or partial skeleton is shown above the form fields. The user has no progressive feedback during verification.

#### L-05 — `LocationMapPicker` marker `aria-label` is English
- **File:** `src/components/claim-form/LocationMapPicker.tsx` line 10.
- **Code:** `aria-label="Selected Incident Location"`.
- **Impact:** Screen reader announces English label in Arabic session.

#### L-06 — `VerifiedPolicySummary` renders hardcoded status translations inline
- **File:** `src/components/claim-form/VerifiedPolicySummary.tsx` lines 42–49.
- **Code:** `policy.status === "ACTIVE" ? "فعّالة" : policy.status === "EXPIRED" ? "منتهية" : ...`.
- **Description:** The status is translated inline with ternary logic, bypassing the i18n system (`claimStatus.*` keys exist). Locale switching will not affect this output.

---

## Missing Features / Gaps

### MF-01 — No success feedback after modal submit before navigation
- After `handleCreate` returns, `useClaimIntake` fires a toast (`toast("success", ...)`) and immediately calls `navigate(/claims/:id)`. There is no momentary success banner inside the modal before it closes and navigates. This is fast enough that users may not see the toast if the navigation is instantaneous.

### MF-02 — No incident date validation against policy effective dates in the front-end
- The API validates `POLICY_NOT_ACTIVE_ON_DATE`, but the front-end only validates that the date is non-empty. The verified policy response (`PolicyVerificationResponse`) includes `policy.startDate` and `policy.expiryDate`; these could be used for immediate client-side validation.

### MF-03 — No location description field validation for minimum length
- `incidentLocation` is validated only as "required" (non-empty after trim). There is no minimum length. A user could submit a single character.

### MF-04 — `AddClaimModal` sends the payload to `onSubmit` (the outer hook) which calls `toCreateClaimRequest`, but the modal itself does not know what fields the backend actually requires
- The modal's `NewClaimData` type (`src/components/claim-form/claimFormConstants.ts`) does not include `policyId` or `plateNumber` — these are injected by `useClaimIntake`. If the modal's `onSubmit` prop is ever called from a different context that forgets to inject them, `toCreateClaimRequest` will throw and the error will appear as an unexpected English message.

### MF-05 — No `isEligible` check shown to the user after policy verification in Modal path
- `PolicyVerificationResponse.isEligible` is returned by the API and may be `false` even on a 200 response (with an `eligibilityHint`). `VerifiedPolicyResult` (the success screen in `PolicyVerificationModal`) is not examined here, but `AddClaimModal` and `useClaimIntake` do not check `verifiedPolicy.isEligible` before allowing claim creation. A non-eligible policy can proceed through the form.

### MF-06 — No keyboard shortcut / focus management for map picker
- After clicking the map to drop a pin, focus returns to the map container (Leaflet default). There is no keyboard alternative to place a pin (a text field for manual lat/lng entry does not exist). Users who cannot use a mouse have no way to set coordinates.

---

## Recommendations

### Fix Hardcoded Strings (Priority: High)
1. **`AddClaimModalFooter`** — replace `"Cancel"`, `"Create Claim"`, `"Required fields must be filled"` with `t("common.cancel")`, a new `t("claims.createClaim")` key, and a new `t("claims.requiredFieldsHint")` key.
2. **`AddClaimModal`** — replace `title="Create New Claim"` with `title={t("claims.addClaim")}` (key already exists).
3. **`FormSectionHeader`** — replace `"* Required"` with `t("validation.required")` or a dedicated key.
4. **`PreciseLocationSection`** — replace `"* Required"` and the fallback coordinate error with i18n keys.
5. **`INCIDENT_TYPE_OPTIONS` in `claimFormConstants.ts`** — accept a `t` function parameter or use a factory that maps enum values to `t("intake.incidentTypes.*")` keys.
6. **`validation.ts`** — validator functions return raw English strings. Options: (a) return error code strings (`"required"`, `"incidentType.invalid"`) and translate at the render layer; (b) accept a `t` function; (c) create Arabic equivalents.
7. **`api/client.ts`** — the three fallback messages in `getApiErrorMessage` should be i18n keys resolved at the call site, or the function should accept a `t` instance.

### Fix `AddClaimModal` being dead code (Priority: Critical)
- Either pass `useModalIntake={true}` to `<ClaimsList />` in `App.tsx` to activate the modal path, or remove the modal and its supporting components if the V3 wizard replaces it permanently. Leaving inert, buggy code in the codebase creates maintenance confusion.

### Fix Map Picker Race Condition (Priority: Medium)
- In `LocationMapPicker`, gate the `onSelect` call inside `MapEventsHandler.click` with the `disabled` prop: `if (!disabled) onSelect(...)`. Pass `disabled` through to the event handler.

### Fix Accessibility Issues (Priority: Medium)
1. Add `tabIndex={-1}` (or `aria-hidden`) to the hidden lat/lng inputs in `PreciseLocationSection`, or use `type="hidden"` to remove them from tab order entirely.
2. Add `aria-expanded={open}` and `aria-controls` to the map toggle button.
3. Translate the map marker `aria-label` in `LocationMapPicker`.
4. Add `dir="rtl"` to the `Modal` panel when locale is Arabic, or handle it with a CSS `[dir]` attribute on the root.

### Add Front-end Date Validation (Priority: Medium)
- Extend `FORM_VALIDATORS.incidentDate` to validate the date is a parseable date and falls within the verified policy's `startDate`–`expiryDate` range, using the data already available in `verifiedPolicy`.

### Implement `isEligible` Check (Priority: High)
- In `useClaimIntake.handleCreate` (or `VerifiedPolicyResult`), check `verifiedPolicy.isEligible`. If `false`, show `verifiedPolicy.eligibilityHint` to the officer before allowing them to proceed to the claim form.

### Fix `useClaimIntake` stale `verifiedPolicy` (Priority: Low)
- Call `setVerifiedPolicy(null)` after successful navigation in `handleCreate`, or reset the hook when the page remounts.

---

## Files Audited

| File | Role |
|---|---|
| `src/components/ui/AddClaimModal.tsx` | Main claim form modal |
| `src/components/ui/AddClaimModalFooter.tsx` | Footer buttons |
| `src/components/ui/PolicyVerificationModal.tsx` | Step 1 policy verification modal |
| `src/components/ui/Modal.tsx` | Base modal/drawer component |
| `src/components/claim-form/ClaimIncidentSection.tsx` | Incident type/location/date fields |
| `src/components/claim-form/PreciseLocationSection.tsx` | Map pin section |
| `src/components/claim-form/LocationMapPicker.tsx` | Leaflet map component |
| `src/components/claim-form/VerifiedPolicySummary.tsx` | Read-only policy/vehicle/customer summary |
| `src/components/claim-form/ClaimIntakeBanner.tsx` | Informational banner |
| `src/components/claim-form/FormSectionHeader.tsx` | Section header |
| `src/components/claim-form/claimFormConstants.ts` | Form constants, validators, types |
| `src/hooks/useClaimIntake.ts` | Orchestration hook |
| `src/hooks/useForm.ts` | Generic form state hook |
| `src/hooks/usePolicyVerification.ts` | Policy verification API hook |
| `src/api/claims.service.ts` | Re-export barrel |
| `src/api/claims.create.ts` | `createClaim` / `toCreateClaimRequest` |
| `src/api/client.ts` | Axios client + error helpers |
| `src/utils/validation.ts` | Validation helpers |
| `src/types/policy.ts` | `PolicyVerificationResponse` etc. |
| `src/types/claims.ts` | `ClaimSummary`, `CreateClaimDraft` etc. |
| `src/pages/ClaimsList.tsx` | Claims list page (entry point) |
| `src/pages/TrackClaim.tsx` | Public claim tracking page |
| `src/pages/IncidentClaimNew.tsx` | Incident-first claim creation page |
| `src/pages/IncidentDetails.tsx` | Incident detail page |
| `src/App.tsx` | Routing |
| `src/i18n/messages.ar.ts` | Arabic translations |
