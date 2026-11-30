import type { ReactNode } from "react";

import { CheckIcon } from "lucide-react";

import { cn } from "../../../shared/lib";
import { Button } from "../../../shared/ui/button";

interface MemberChoiceButtonProps {
  isChosen: boolean;
  onChoose: () => void;
  isWrapping?: boolean;
  children: ReactNode;
}

// The chosen item is told by a check mark and `aria-pressed`, not by colour alone.
export function MemberChoiceButton({ isChosen, onChoose, isWrapping = false, children }: MemberChoiceButtonProps) {
  return (
    <Button
      type="button"
      variant={isChosen ? "secondary" : "ghost"}
      aria-pressed={isChosen}
      className={cn("justify-start", isWrapping && "h-auto py-1.5 text-left whitespace-normal")}
      onClick={onChoose}
    >
      <CheckIcon aria-hidden="true" className={isChosen ? undefined : "invisible"} />
      {children}
    </Button>
  );
}
