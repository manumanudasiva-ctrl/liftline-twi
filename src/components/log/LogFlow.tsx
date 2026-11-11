"use client";

import { useState } from "react";
import LogForms, { type LogFormsProps } from "@/components/log/LogForms";
import WarmupCheck from "@/components/log/WarmupCheck";
import type { WellnessSuggestion } from "@/lib/wellness";

type LogFlowProps = LogFormsProps & {
  initialSuggestion: WellnessSuggestion | null;
};

// Keep the L13 warm-up check ahead of the unchanged logging form.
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
