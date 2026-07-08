type Status = "Pending" | "Accepted" | "Rejected" | "Waitlisted" | "Draft" | "In Progress" | "Submitted";

const STYLES: Record<Status, string> = {
  Pending: "bg-warning/15 text-warning-foreground border border-warning/30",
  Accepted: "bg-success/15 text-success border border-success/30",
  Rejected: "bg-destructive/15 text-destructive border border-destructive/30",
  Waitlisted: "bg-accent/15 text-accent border border-accent/30",
  Draft: "bg-secondary text-secondary-foreground border",
  "In Progress": "bg-primary/10 text-primary border border-primary/30",
  Submitted: "bg-success/15 text-success border border-success/30",
};

const DOT: Record<Status, string> = {
  Accepted: "bg-success",
  Submitted: "bg-success",
  Rejected: "bg-destructive",
  Waitlisted: "bg-accent",
  Pending: "bg-warning",
  "In Progress": "bg-primary",
  Draft: "bg-muted-foreground",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${DOT[status]}`} />
      {status}
    </span>
  );
}
