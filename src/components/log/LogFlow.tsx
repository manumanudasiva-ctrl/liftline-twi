"use client";

import { useState } from "react";
import LogForms, { type LogFormsProps } from "@/components/log/LogForms";
import WarmupCheck from "@/components/log/WarmupCheck";
import type { WellnessSuggestion } from "@/lib/wellness";

type LogFlowProps = LogFormsProps & {
  initialSuggestion: WellnessSuggestion | null;
};

// Warm-up check, then the proof step and log form. Move the check branch to change that order.
export default function LogFlow({ initialSuggestion, ...logProps }: LogFlowProps) {
  const [suggestion, setSuggestion] = useState(initialSuggestion);
  const [showCheck, setShowCheck] = useState(initialSuggestion === null);

  if (showCheck) {
    return (
      <WarmupCheck
        onComplete={(next) => {
          setSuggestion(next);
          setShowCheck(false);
        }}
        onSkip={() => setShowCheck(false)}
      />
    );
  }

  return <LogForms {...logProps} wellnessSuggestion={suggestion} />;
}
