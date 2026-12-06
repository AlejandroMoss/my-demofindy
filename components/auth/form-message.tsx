import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface FormMessageProps {
  tone: "error" | "success";
  children: ReactNode;
}

export function FormMessage({ tone, children }: FormMessageProps) {
  return (
    <Alert variant={tone === "error" ? "destructive" : "default"} role={tone === "error" ? "alert" : "status"}>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
