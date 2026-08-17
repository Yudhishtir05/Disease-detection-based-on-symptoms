import { Link } from "@tanstack/react-router";
import { Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UserNav() {
  return (
    <div className="flex items-center gap-2">
      <Button asChild size="sm" variant="default" className="h-8 gap-1.5 text-xs font-semibold">
        <Link to="/analyze">
          <Stethoscope className="h-3.5 w-3.5" /> Start Checkup
        </Link>
      </Button>
    </div>
  );
}

