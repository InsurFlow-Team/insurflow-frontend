type StepNumber = 1 | 2 | 3;

interface WizardStepBarProps {
  currentStep: StepNumber;
  labels: readonly [string, string, string];
  descriptions?: readonly [string, string, string];
  ariaLabel: string;
}

export default function WizardStepBar({
  currentStep,
  labels,
  descriptions,
  ariaLabel,
}: WizardStepBarProps) {
  return (
    <nav aria-label={ariaLabel} className="w-full">
      <ol className="grid grid-cols-3 gap-0">
        {labels.map((label, index) => {
          const stepNumber = (index + 1) as StepNumber;
          const isCurrent = stepNumber === currentStep;
          const isCompleted = stepNumber < currentStep;
          const isLast = index === labels.length - 1;

          const circleStyle =
            isCurrent || isCompleted
              ? "border-primary bg-primary text-white"
              : "border-border bg-surface text-text-muted";

          const labelStyle = isCurrent
            ? "font-semibold text-primary"
            : "text-text-muted";

          const connectorStyle = isCompleted ? "bg-primary" : "bg-border";

          return (
            <li
              key={stepNumber}
              className="relative flex min-w-0 flex-col items-center"
            >
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute top-4 z-0 h-1 rounded-full ${connectorStyle}`}
                  style={{ insetInlineStart: "50%", width: "100%" }}
                />
              )}

              <span
                aria-current={isCurrent ? "step" : undefined}
                className={[
                  "relative z-10 flex h-9 w-9 shrink-0 items-center",
                  "justify-center rounded-full border-2 text-sm font-semibold",
                  circleStyle,
                ].join(" ")}
              >
                {isCompleted ? "✓" : stepNumber}
              </span>

              <span
                className={`mt-2 max-w-full text-center text-xs sm:text-sm ${labelStyle}`}
              >
                {label}
              </span>

              {descriptions?.[index] && (
                <span className="hidden sm:block text-[11px] text-muted-foreground mt-0.5 text-center line-clamp-1 max-w-[180px]">
                  {descriptions[index]}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
