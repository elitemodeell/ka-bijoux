import { ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right" | "scale";
}

export default function AnimatedSection({
  children,
  className = "",
}: Props) {
  return <div className={className}>{children}</div>;
}
