import { createFileRoute } from "@tanstack/react-router";
import { ApplyWizard } from "@/routes/student.apply";

export const Route = createFileRoute("/student/apply/final-year")({
  component: () => <ApplyWizard track="FinalYear" />,
});
