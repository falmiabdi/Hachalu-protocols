import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import MessagesInbox from "@/components/common/messages-inbox";
import { openConversation, fetchConversations } from "@/store/chat/chat-slice";

/**
 * Seller Messages — same layout/component the buyer uses in
 * /shop/account?tab=messages so the experience is identical across
 * roles. If the page is opened with location.state.openContext
 * (e.g. from the "Contact Buyer" button on the orders page), we open
 * that conversation first so the seller lands directly inside the
 * thread.
 */
function SellerMessages() {
  const dispatch = useDispatch();
  const location = useLocation();
  const { conversations } = useSelector((s) => s.chat);
  const [pendingKey, setPendingKey] = useState(null);

  /* When the seller arrives from "Contact Buyer", we want to:
       1. ensure the conversation exists (openConversation upserts),
       2. refresh the conversation list so MessagesInbox can find it,
       3. record the key so MessagesInbox can auto-select it. */
  useEffect(() => {
    const openContext = location.state?.openContext;
    if (!openContext) return;
    (async () => {
      const action = await dispatch(openConversation(openContext));
      const convo = action.payload;
      if (convo?.key) setPendingKey(convo.key);
      dispatch(fetchConversations());
    })();
  }, [dispatch, location.state?.openContext]);

  return (
    <div className="-m-4 md:-m-6">
      <MessagesInbox
        emptyHint="No conversations yet. Buyers will reach out about their orders here."
        preselectKey={pendingKey}
        conversations={conversations}
      />
    </div>
  );
}

export default SellerMessages;
