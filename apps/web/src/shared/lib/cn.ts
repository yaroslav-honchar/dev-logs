import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The six text roles are one group (`globals.css`), so the last one in a class list wins like any other utility.
const merge = extendTailwindMerge<"type-role">({
  extend: {
    classGroups: {
      "type-role": [
        "type-page-title",
        "type-title-2",
        "type-heading",
        "type-body",
        "type-callout",
        "type-caption",
      ],
    },
    conflictingClassGroups: {
      "type-role": ["font-size", "leading", "font-weight"],
    },
  },
});

export const cn = (...inputs: ClassValue[]) => {
  return merge(clsx(inputs));
};
