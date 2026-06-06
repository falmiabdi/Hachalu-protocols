import MessagesInbox from "@/components/common/messages-inbox";

/**
 * Admin Messages — uses the same MessagesInbox as buyers/sellers so
 * the messaging UX is identical across roles. Shows every thread the
 * admin participates in (order chats, shop chats, support).
 */
function AdminMessages() {
  return (
    <div className="-m-4 md:-m-6">
      <MessagesInbox emptyHint="No conversations yet. You'll be added to threads where buyers, sellers or delivery agents tag the admin team." />
    </div>
  );
}

export default AdminMessages;
