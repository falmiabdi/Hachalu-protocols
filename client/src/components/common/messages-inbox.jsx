import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchConversations } from "@/store/chat/chat-slice";
import { getSocket } from "@/lib/socket";
import { ChatPanel } from "@/components/common/chat-panel";
import UserAvatar from "@/components/common/user-avatar";
import VerificationBadge, { getVerificationTier } from "@/components/common/verification-badge";
import { LifeBuoy, MessageCircle, ArrowLeft, Mail, CalendarDays, MessageSquare } from "lucide-react";

const fmtListTime = (d) => {
  if (!d) return "";
  const date = new Date(d);
  const today = new Date();
  if (date.toDateString() === today.toDateString())
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

const fmtJoined = (d) =>
  d ? new Date(d).toLocaleDateString([], { month: "short", year: "numeric" }) : "—";

/**
 * MessagesInbox — a Telegram/WhatsApp-style conversation list + active chat + profile panel, for ANY role.
 *
 * Lists every conversation the user participates in (seller chats,
 * delivery chats, order threads, support) so buyers, sellers and agents
 * have one place to talk to everyone — not a support-only screen.
 *
 * Props:
 *   filter(conversation) → optional predicate to narrow the list
 *   emptyHint            → text shown when the list is empty
 *   preselectKey         → conversation `key` to auto-select on mount
 *                          (used when redirected from "Contact Buyer")
 */
export default function MessagesInbox({ filter, emptyHint = "No conversations yet.", preselectKey }) {
  const dispatch = useDispatch();
  const { conversations, messages, activeConversation } = useSelector((s) => s.chat);
  const { user } = useSelector((s) => s.auth);
  const myId = (user?.id || user?._id)?.toString();
  const [selected, setSelected] = useState(null);

  /* Keep the conversation list live AND fully populated for EVERY role,
     mirroring the admin shell (admin-view/sidebar.jsx). Without this a
     buyer-initiated DM (and the buyer's populated profile) only surfaced
     after a manual page reload — support "worked" only because the
     always-mounted admin sidebar refetches on these same socket events.
     The refetch pulls the fully-populated list, so the new thread appears
     in real time with the other party's name/email/role/avatar. */
  useEffect(() => {
    dispatch(fetchConversations());
    const socket = getSocket();
    const refetch = () => dispatch(fetchConversations());
    socket.on("conversation:updated", refetch);
    socket.on("message:new", refetch);
    return () => {
      socket.off("conversation:updated", refetch);
      socket.off("message:new", refetch);
    };
  }, [dispatch]);

  /* Auto-select the requested conversation as soon as it appears in
     the list. Runs again whenever the list refreshes — so opening a
     fresh thread via "Contact Buyer" lands the seller inside it. */
  useEffect(() => {
    if (!preselectKey || selected?.key === preselectKey) return;
    const match = (conversations || []).find((c) => c.key === preselectKey);
    if (match) setSelected(match);
  }, [preselectKey, conversations, selected?.key]);

  /* Re-point the open thread at the freshly fetched object whenever the
     list refreshes. `selected` is a click-time snapshot, so without this
     a thread selected before its participants were populated would keep
     showing "Unknown"/"—" even after a good refetch lands. */
  useEffect(() => {
    if (!selected?._id) return;
    const fresh = (conversations || []).find((c) => c._id === selected._id);
    if (fresh && fresh !== selected) setSelected(fresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations]);

  const list = (conversations || []).filter((c) => (filter ? filter(c) : true));

  // The other participant on the selected thread (for the profile panel).
  const other = selected?.participants?.find(
    (p) => (p.user?._id || p.user)?.toString() !== myId
  )?.user;
  /* Message count + shared-images grid come from the OPEN thread's loaded
     messages (state.chat.messages), since a Conversation never carries its
     own messages array. Gate on the selected thread being the active one
     so we never render another thread's data. */
  const viewingActive = selected?._id && activeConversation?._id === selected._id;
  const threadMessages = viewingActive ? messages || [] : [];
  const images = threadMessages.flatMap((m) =>
    (m.attachments || []).filter((a) => a.kind === "image")
  );

  return (
    <div className="animate-fade-in p-4 md:p-6">
      <div className="mb-4 flex items-center gap-2 border-b border-border pb-4">
        <MessageCircle className="h-6 w-6 text-blue-600" />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            Messages
          </h1>
          <p className="text-xs font-semibold text-muted-foreground">
            All your conversations in one place
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm lg:grid lg:h-[calc(100vh-12rem)] lg:grid-cols-[320px_1fr_300px]">
        {/* ── Conversation list ─────────────────────────────── */}
        <div className={`border-border lg:border-r ${selected ? "hidden lg:block" : "block"} overflow-y-auto`}>
          {list.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">{emptyHint}</div>
          ) : (
            list.map((c) => {
              const otherUser = c.participants?.find(
                (p) => (p.user?._id || p.user)?.toString() !== myId
              )?.user;
              const name = otherUser?.userName || c.title || "Conversation";
              const active = selected?._id === c._id;
              return (
                <button
                  key={c._id}
                  onClick={() => setSelected(c)}
                  className={`flex w-full items-center gap-3 border-b border-border px-3 py-3 text-left transition ${
                    active ? "bg-blue-50 dark:bg-blue-500/10" : "hover:bg-muted"
                  }`}
                >
                  <UserAvatar
                    src={otherUser?.profilePhoto || otherUser?.sellerInfo?.profileImage}
                    name={name}
                    verified={!!otherUser?.sellerInfo?.isVerified}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1 truncate text-sm font-bold text-foreground">
                        {name}
                        <VerificationBadge user={otherUser} size="sm" />
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{fmtListTime(c.lastMessageAt)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-muted-foreground">{c.lastMessage || "No messages yet"}</p>
                      {c.unread > 0 && (
                        <span
                          className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: "#EF4444" }}
                        >
                          {c.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* ── Chat window ───────────────────────────────────── */}
        <div className={`flex flex-col ${selected ? "block" : "hidden lg:flex"}`}>
          {selected ? (
            <div className="flex h-full flex-col">
              {/* Mobile back bar */}
              <button
                onClick={() => setSelected(null)}
                className="flex items-center gap-2 border-b border-border px-4 py-2 text-sm font-semibold text-foreground lg:hidden"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <div className="flex-1 p-3">
                <ChatPanel conversation={selected} />
              </div>
            </div>
          ) : (
            <div className="flex h-[28rem] flex-col items-center justify-center text-muted-foreground lg:h-full">
              <MessageCircle className="mb-2 h-10 w-10" />
              <p className="text-sm">Select a conversation to start chatting.</p>
            </div>
          )}
        </div>

        {/* ── Profile panel (desktop lg+) ───────────────────
            Mirrors the support team's pattern so a buyer who initiates
            a shop DM has their userName/email/role/avatar visible to the
            seller as soon as the thread is opened — not just on xl. */}
        {selected && (
          <div className="hidden border-l border-border bg-muted/30 p-5 lg:block overflow-y-auto">
            <div className="flex flex-col items-center text-center">
              <UserAvatar
                src={other?.profilePhoto || other?.sellerInfo?.profileImage}
                name={other?.userName || "Unknown"}
                verified={!!other?.sellerInfo?.isVerified}
                size="xl"
              />
              <p className="mt-3 flex items-center gap-1 text-lg font-extrabold text-foreground">
                {other?.userName || "Unknown"}
                <VerificationBadge user={other} size="md" />
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {other?.role?.replace("_", " ") || "user"}
              </p>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Online
              </span>
            </div>

            <dl className="mt-6 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-bold uppercase text-muted-foreground">Email</dt>
                  <dd className="truncate text-foreground">{other?.email || "—"}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <dt className="text-[11px] font-bold uppercase text-muted-foreground">Joined</dt>
                  <dd className="text-foreground">{fmtJoined(other?.createdAt || selected?.createdAt)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MessageSquare className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <dt className="text-[11px] font-bold uppercase text-muted-foreground">Messages</dt>
                  <dd className="text-foreground">{threadMessages.length}</dd>
                </div>
              </div>
            </dl>

            {images.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-[11px] font-bold uppercase text-muted-foreground">
                  Uploaded images ({images.length})
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {images.slice(0, 9).map((a, i) => (
                    <a key={i} href={a.url} target="_blank" rel="noreferrer">
                      <img src={a.url} alt="" className="h-16 w-full rounded-lg object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}