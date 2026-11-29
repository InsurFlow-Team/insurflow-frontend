import type { ReactNode } from "react";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import Button from "../../ui/Button";
import { useTranslation } from "../../../i18n/context";

export interface V3StepDefinition {
  id: number;
  title: string;
  description: string;
  available: boolean;
}

interface V3WizardShellProps {
  steps: V3StepDefinition[];
  currentStep: number;
  completedSteps: number[];
  canContinue: boolean;
  isLastStep: boolean;
  onStepChange: (step: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  onSaveDraft: () => void;
  nextLabel?: string;
  previousLabel?: string;
  continueBlockers?: string[];
  children: ReactNode;
}

export default function V3WizardShell({
  steps,
  currentStep,
  completedSteps,
  canContinue,
  isLastStep,
  onStepChange,
  onPrevious,
  onNext,
  onSaveDraft,
  nextLabel,
  previousLabel,
  continueBlockers = [],
  children,
}: V3WizardShellProps) {
  const { locale, dir } = useTranslation();
  const L = (en: string, ar: string) => (locale === "ar" ? ar : en);
  const current = steps.find((step) => step.id === currentStep);

  return (
    <main className="v3-workspace mx-auto max-w-7xl space-y-5 pb-10" dir={dir}>
      <header className="v3-hero rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5"><div>
        <p className="v3-eyebrow">
          {L("FNOL workspace · V3", "مساحة عمل البلاغ الأولي · V3")}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
          {L("Start an accident report", "تسجيل حادث")}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6">
          {L(
            "Record the incident, its reporter, and trusted accident facts. Claim opening is a separate action after registration.",
            "سجّل الحادث والمبلّغ ووقائع الحادث الموثوقة. فتح المطالبة إجراء منفصل بعد التسجيل.",
          )}
        </p>
        </div><div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs"><p className="font-bold">{L("Guided intake", "تسجيل موجّه")}</p><p className="mt-1 text-white/70">{L("5 controlled steps", "5 خطوات مضبوطة")}</p></div></div>
      </header>

      <nav aria-label={L("FNOL progress", "تقدم بلاغ الحادث")} className="v3-progress rounded-2xl border border-border bg-surface p-3 sm:p-4">
        <ol className="v3-progress-list">
          {steps.map((step) => {
            const completed = completedSteps.includes(step.id);
            const active = step.id === currentStep;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={!step.available}
                  aria-current={active ? "step" : undefined}
                  onClick={() => onStepChange(step.id)}
                  className={`v3-step flex w-full items-start gap-2 rounded-xl p-3 text-start transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-55 ${
                    active ? "v3-step-active text-text" : "hover:bg-surface-muted"
                  }`}
                >
                  {completed ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : step.available ? <span className="v3-step-number">{step.id}</span> : <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                  <span>
                    <span className="block text-xs font-bold">{step.id}. {step.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-4 text-text-muted">{step.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <section aria-labelledby="v3-current-step" className="v3-content-card rounded-2xl border bg-surface p-5 sm:p-7">
        <div className="mb-6 border-b border-border pb-4">
          <p className="text-xs font-semibold text-primary">{L("Current step", "الخطوة الحالية")}</p>
          <h2 id="v3-current-step" className="mt-1 text-xl font-bold text-text">{current?.title}</h2>
          <p className="mt-1 text-sm text-text-muted">{current?.description}</p>
        </div>
        {children}
      </section>

      <footer className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 p-4 shadow-md backdrop-blur">
        <Button variant="ghost" onClick={onSaveDraft}>{L("Save draft", "حفظ المسودة")}</Button>
        <div className="flex flex-col items-end gap-2">
          {continueBlockers.length > 0 && <div role="alert" className="max-w-xl rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-right text-xs text-amber-950"><p className="font-semibold">{L("Complete the following before continuing:", "أكمل المتطلبات التالية قبل المتابعة:")}</p><ul className="mt-1 list-inside list-disc space-y-0.5">{continueBlockers.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}
          <div className="flex gap-3">
          <Button variant="secondary" onClick={onPrevious} disabled={currentStep === 1}>{previousLabel ?? L("Previous", "السابق")}</Button>
          {!isLastStep && <Button onClick={onNext} disabled={!canContinue}>{nextLabel ?? L("Continue", "متابعة")}</Button>}
          </div>
        </div>
      </footer>
    </main>
  );
}
