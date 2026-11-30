import type { ReactNode } from "react";

import { CheckIcon } from "lucide-react";

import { cn } from "../../../shared/lib";
import { Button } from "../../../shared/ui/button";

type MemberChoiceButtonProps = {
  isChosen: boolean;
  onChoose: () => void;
  isWrapping?: boolean;
  // Drawn before the label (an avatar, an icon); the check mark is at the right end.
  leading?: ReactNode;
  children: ReactNode;
};

// The chosen item is told by a check mark and `aria-pressed`, not by colour alone.
export const MemberChoiceButton = ({
  isChosen,
  onChoose,
  isWrapping = false,
  leading,
  children,
}: MemberChoiceButtonProps) => {
  return (
    <Button
      type="button"
      variant={isChosen ? "secondary" : "ghost"}
      aria-pressed={isChosen}
      className={cn("justify-start", isWrapping && "h-auto py-1.5 text-left whitespace-normal")}
      onClick={onChoose}
    >
      {leading}
      {children}
      <CheckIcon aria-hidden="true" className={cn("ml-auto shrink-0", !isChosen && "invisible")} />
    </Button>
  );
};
