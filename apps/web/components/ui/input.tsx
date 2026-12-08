import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => (
  <input type={type} className={cn("flex h-11 w-full rounded-md border border-[#d9dade] bg-white px-3 py-2 text-sm text-[#17181c] shadow-sm placeholder:text-[#9a9ca2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1b48e8] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50", className)} ref={ref} {...props} />
));
Input.displayName = "Input";

export { Input };
