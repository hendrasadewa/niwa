export type ContainerMaxWidth = "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "full";

export const containerMaxWidthClasses: Record<ContainerMaxWidth, string> = {
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
  full: "max-w-none",
};
