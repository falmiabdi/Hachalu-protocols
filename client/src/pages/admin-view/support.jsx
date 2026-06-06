import MessagesInbox from "@/components/common/messages-inbox";
import { LifeBuoy } from "lucide-react";

/**
 * Admin Support — same MessagesInbox component used everywhere else,
 * filtered to support-context conversations. Keeps the support inbox
 * visually + behaviorally identical to /admin/messages so admins move
 * between the two without re-learning the UI.
 */
export default function AdminSupport() {
  return (
    <div className="animate-fade-in">
      <div className="mb-2 flex items-center gap-2 border-b border-border px-4 pb-3 pt-4 md:px-6">
        <LifeBuoy className="h-6 w-6 text-blue-600" />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Support Inbox
          </h1>
          <p className="text-xs font-semibold text-muted-foreground">
            Reply to customer help requests in real time.
          </p>
        </div>
      </div>
      <MessagesInbox
        filter={(c) => c.context === "support"}
        emptyHint="No support conversations yet."
      />
    </div>
  );
}
