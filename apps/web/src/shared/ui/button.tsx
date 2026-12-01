import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";

import { cn } from "@/shared/lib/cn";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md type-body font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive-fill text-white hover:bg-destructive-fill/90 focus-visible:ring-destructive/30",
        outline:
          "border border-input bg-background shadow-card hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-foreground/10",
        ai: "bg-(image:--ai-gradient) text-ai-foreground hover:brightness-110 focus-visible:ring-ai-from/50 aria-disabled:opacity-60 aria-disabled:saturate-50 aria-disabled:hover:brightness-100",
        ghost:
          "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        "default": "h-7 px-3 has-[>svg]:px-2.5",
        "xs": "h-5 gap-1 rounded-md px-2 type-callout has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        "sm": "h-6 gap-1.5 rounded-md px-2.5 has-[>svg]:px-2",
        "lg": "h-9 rounded-md px-5 has-[>svg]:px-4",
        "icon": "size-7",
        "icon-xs": "size-5 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-6",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "ghost",
      size: "default",
    },
  },
);

const Button = ({
  className,
  variant = "ghost",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button">
  & VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) => {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
};

export { Button, buttonVariants };
