import { Check } from "lucide-react";

interface Props {
  steps: string[];
  current: number; // 0-indexed
}

export function Stepper({ steps, current }: Props) {
  return (
    <ol className="flex w-full items-center">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center">
            <div className="flex items-center gap-3">
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                done ? "bg-success text-success-foreground" : active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
              }`}>
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <div className={`hidden text-sm sm:block ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{label}</div>
            </div>
            {i < steps.length - 1 && (
              <div className={`mx-3 h-px flex-1 ${done ? "bg-success" : "bg-border"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
