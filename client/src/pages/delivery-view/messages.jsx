import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import MessagesInbox from "@/components/common/messages-inbox";
import { openConversation, fetchConversations } from "@/store/chat/chat-slice";

/**
 * Delivery Agent Messages — same MessagesInbox layout used by buyers,
 * sellers and admins. Lists order/job conversations the agent is part of.
 * Supports redirect-with-preselect via location.state.openContext.
 */
function DeliveryMessages() {
  const dispatch = useDispatch();
  const location = useLocation();
  const [pendingKey, setPendingKey] = useState(null);

  useEffect(() => {
    const openContext = location.state?.openContext;
    if (!openContext) return;
    (async () => {
      const action = await dispatch(openConversation(openContext));
      if (action.payload?.key) setPendingKey(action.payload.key);
      dispatch(fetchConversations());
    })();
  }, [dispatch, location.state?.openContext]);

  return (
    <div className="-m-4 md:-m-6">
      <MessagesInbox
        emptyHint="No conversations yet. Job posters will chat with you here once you accept work."
        preselectKey={pendingKey}
      />
    </div>
  );
}

export default DeliveryMessages;
