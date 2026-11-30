import { AvatarLook } from "@/shared/lib/avatar-look";
import { cn } from "@/shared/lib/cn";

// Tints only: the initials are in the label colour, so they stay readable in both schemes.
const AVATAR_TINTS = ["bg-mac-blue/25", "bg-mac-green/25", "bg-mac-mint/25", "bg-mac-orange/25", "bg-mac-purple/25"];

type AvatarProps = {
  name: string;
  // Same seed, same colour.
  seed: string;
  className?: string;
};

// Decorative: the name is always written beside it.
const Avatar = ({ name, seed, className }: AvatarProps) => {
  return (
    <span
      aria-hidden="true"
      data-slot="avatar"
      className={cn(
        "text-foreground type-caption inline-flex shrink-0 items-center justify-center rounded-full leading-none",
        "size-6",
        AVATAR_TINTS[AvatarLook.colorIndex(seed, AVATAR_TINTS.length)],
        className,
      )}
    >
      {AvatarLook.initials(name)}
    </span>
  );
};

export { Avatar };
