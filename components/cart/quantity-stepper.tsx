import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface QuantityStepperProps {
  value: number;
  max: number;
  label: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function QuantityStepper({ value, max, label, disabled = false, onChange }: QuantityStepperProps) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-lg border">
      <Button
        variant="ghost"
        size="icon"
        className="size-11"
        aria-label="Quitar una unidad"
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus />
      </Button>
      <span className="w-10 text-center text-sm font-medium" aria-live="polite">
        {value}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-11"
        aria-label="Añadir una unidad"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus />
      </Button>
    </div>
  );
}
