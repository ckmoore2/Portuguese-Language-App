import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EmailField({ id = "email" }: { id?: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-base">Email</Label>
      <Input id={id} name="email" type="email" autoComplete="email" required maxLength={254} className="h-11 bg-card text-base md:text-base" />
    </div>
  );
}
