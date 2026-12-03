import { CompassIcon } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./_shared";

export default function NotFound() {
  return (
    <EmptyState icon={<CompassIcon className="size-7" />} title="This page went off the map">
      <p className="text-sm text-muted-foreground">The link may be broken, or the page may have moved.</p>
      <Button asChild>
        <Link to="/">Back home</Link>
      </Button>
    </EmptyState>
  );
}
