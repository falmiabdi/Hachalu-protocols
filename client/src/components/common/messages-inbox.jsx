import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchConversations } from "@/store/chat/chat-slice";
import { ChatPanel } from "@/components/common/chat-panel";
import UserAvatar from "@/components/common/user-avatar";
import { MessageCircle } from "lucide-react";

const CONTEXT_LABEL = {
  shop: "Seller",
  order: "Order",
  job: "Delivery",
  support: "Support",
};

/**
 * MessagesInbox — a conversation list + active chat, for ANY role.
 *
 * Lists every conversation the user participates in (seller chats,
 * delivery chats, order threads, support) so buyers, sellers and agents
 * have one place to talk to everyone — not a support-only screen.
 *
 * Props:
 *   filter(conversation) → optional predicate to narrow the list
 *   emptyHint            → text shown when the list is empty
 */
export default function MessagesInbox({ filter, emptyHint = "No conversations yet." }) {
  const dispatch = useDispatch();
  const { conversations } = useSelector((s) => s.chat);
  const { user } = useSelector((s) => s.auth);
  const myId = (user?.id || user?._id)?.toString();
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  const list = (conversations || []).filter((c) => (filter ? filter(c) : true));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_1fr]">
      {/* Conversation list */}
      <div className="space-y-2">
        {list.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {emptyHint}
          </div>
        ) : (
          list.map((c) => {
            const other = c.participants?.find(
              (p) => (p.user?._id || p.user)?.toString() !== myId
            )?.user;
            const name = other?.userName || c.title || "Conversation";
            const active = selected?._id === c._id;
            return (
              <button
                key={c._id}
                onClick={() => setSelected(c)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                  active ? "border-primary bg-primary/5" : "border-border bg-background hover:border-muted-foreground/40"
                }`}
              >
                <UserAvatar
                  src={other?.profilePhoto}
                  name={name}
                  verified={!!other?.sellerInfo?.isVerified}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-bold text-foreground">{name}</p>
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted-foreground">
                      {CONTEXT_LABEL[c.context] || c.context}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.lastMessage || "No messages yet"}
                  </p>
                </div>
                {c.unread > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                    {c.unread}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Active conversation */}
      <div>
        {selected ? (
          <ChatPanel conversation={selected} />
        ) : (
          <div className="flex h-[30rem] flex-col items-center justify-center rounded-xl border border-dashed border-border text-muted-foreground">
            <MessageCircle className="mb-2 h-10 w-10" />
            <p className="text-sm">Select a conversation to start chatting.</p>
          </div>
        )}
      </div>
    </div>
  );
}
