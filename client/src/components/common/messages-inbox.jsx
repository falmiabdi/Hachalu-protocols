import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchConversations, setActiveConversation } from "@/store/chat/chat-slice";
import { getSocket } from "@/lib/socket";
import { ChatPanel } from "@/components/common/chat-panel";
import UserAvatar from "@/components/common/user-avatar";
import VerificationBadge, { getVerificationTier } from "@/components/common/verification-badge";
import {
  LifeBuoy,
  MessageCircle,
  ArrowLeft,
  Mail,
  CalendarDays,
  MessageSquare,
  Search,
  X,
  History,
} from "lucide-react";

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
  const [query, setQuery] = useState("");
  /* When a row in the contact list is clicked we remember the "other"
     participant id, so the right rail can list every prior thread we've
     had with that person across orders/shop/support — and clicking any
     of them reuses that existing conversation instead of opening a new
     one. Falls back to the selected conversation's "other" if unset. */
  const [activeContactId, setActiveContactId] = useState(null);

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

  /* Helper: pluck the "other" participant for any conversation. Same logic
     the chat header uses — so the inbox grouping key always matches what
     the chat panel considers the counterparty. */
  const otherOf = (c) =>
    c?.participants?.find((p) => (p.user?._id || p.user)?.toString() !== myId)?.user;

  /* Filter, then group by contact identity. A buyer who placed 3 orders
     shows up as ONE row in the side panel (not three) — the row carries
     the buyer's avatar/name plus a small badge showing how many threads
     we share, the latest preview, and the aggregated unread count. */
  const filteredList = (conversations || []).filter((c) => (filter ? filter(c) : true));

  const contactGroups = useMemo(() => {
    const byContact = new Map();
    for (const c of filteredList) {
      const otherUser = otherOf(c);
      // Build a stable identity for grouping. Real users group by _id; support
      // / system threads with no resolvable counterparty fall back to the
      // conversation's own id (one group per thread, never merged).
      const contactId =
        (otherUser?._id || otherUser)?.toString() || `__solo:${c._id}`;
      if (!byContact.has(contactId)) {
        byContact.set(contactId, {
          contactId,
          contact: otherUser || null,
          threads: [],
          unread: 0,
          lastMessageAt: null,
          lastMessage: "",
          fallbackTitle: c.title || "Conversation",
        });
      }
      const g = byContact.get(contactId);
      g.threads.push(c);
      g.unread += Number(c.unread || 0);
      const t = c.lastMessageAt ? new Date(c.lastMessageAt).getTime() : 0;
      const prev = g.lastMessageAt ? new Date(g.lastMessageAt).getTime() : 0;
      if (t >= prev) {
        g.lastMessageAt = c.lastMessageAt;
        g.lastMessage = c.lastMessage || "";
      }
    }
    // Sort threads inside a group most-recent first; sort groups the same way.
    for (const g of byContact.values()) {
      g.threads.sort(
        (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
      );
    }
    return [...byContact.values()].sort(
      (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
    );
  }, [filteredList, myId]);

  /* Search by contact name / email / shop name / role. Empty query →
     show every group. Match is case-insensitive substring. */
  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contactGroups;
    return contactGroups.filter((g) => {
      const u = g.contact || {};
      const hay = [
        u.userName,
        u.email,
        u.sellerInfo?.businessName,
        u.role,
        g.fallbackTitle,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [contactGroups, query]);

  // The other participant on the selected thread (for the profile panel).
  const other = otherOf(selected);

  /* All historical threads shared with the currently-focused contact —
     drives the "Previous conversations with this contact" list in the
     profile panel. Clicking any of them reuses that thread (never spawns
     a new one). */
  const focusedContactId =
    activeContactId || (other && (other._id || other)?.toString()) || null;
  const contactThreads = useMemo(() => {
    if (!focusedContactId) return [];
    const g = contactGroups.find((x) => x.contactId === focusedContactId);
    return g ? g.threads : [];
  }, [contactGroups, focusedContactId]);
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

      <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm md:grid md:min-h-[34rem] md:grid-cols-[260px_1fr] lg:min-h-[40rem] lg:grid-cols-[300px_1fr_280px] xl:grid-cols-[320px_1fr_300px]">
        {/* ── Conversation list ─────────────────────────────── */}
        <div className={`flex flex-col border-border md:border-r ${selected ? "hidden md:flex" : "flex"}`}>
          {/* Sticky search bar — one input controls the whole inbox. */}
          <div className="sticky top-0 z-10 border-b border-border bg-background p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search contacts…"
                aria-label="Search conversations by contact name"
                className="w-full rounded-full border border-border bg-muted/40 pl-8 pr-8 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:bg-background"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {visibleGroups.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                {query ? `No contacts match "${query}".` : emptyHint}
              </div>
            ) : (
              visibleGroups.map((g) => {
                const otherUser = g.contact;
                const name =
                  otherUser?.userName ||
                  otherUser?.sellerInfo?.businessName ||
                  g.fallbackTitle;
                // Latest thread for this contact is what we open on click.
                const latest = g.threads[0];
                const active = focusedContactId === g.contactId;
                const threadCount = g.threads.length;
                return (
                  <button
                    key={g.contactId}
                    onClick={() => {
                      setActiveContactId(g.contactId);
                      setSelected(latest);
                      // Drop badge across every thread we have with this contact
                      // — for instant visual feedback. Server marks read on the
                      // first getMessages call; non-opened threads will be
                      // refreshed by the next list refetch.
                      dispatch(setActiveConversation(latest));
                    }}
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
                          {threadCount > 1 && (
                            <span
                              title={`${threadCount} conversations with this contact`}
                              className="ml-1 rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-muted-foreground"
                            >
                              {threadCount}× threads
                            </span>
                          )}
                        </p>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {fmtListTime(g.lastMessageAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-muted-foreground">
                          {g.lastMessage || "No messages yet"}
                        </p>
                        {g.unread > 0 && (
                          <span
                            className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: "#EF4444" }}
                          >
                            {g.unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ── Chat window ───────────────────────────────────── */}
        <div className={`flex flex-col ${selected ? "block" : "hidden md:flex"}`}>
          {selected ? (
            <div className="flex h-full flex-col">
              {/* Mobile back bar */}
              <button
                onClick={() => setSelected(null)}
                className="flex items-center gap-2 border-b border-border px-4 py-2 text-sm font-semibold text-foreground md:hidden"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <div className="flex-1 p-3">
                {/* key forces a clean remount when the seller switches
                    threads — guarantees state, socket subscriptions and
                    typing indicators all reset rather than carrying
                    across from the previous user. */}
                <ChatPanel key={selected._id} conversation={selected} />
              </div>
            </div>
          ) : (
            <div className="flex h-[28rem] flex-col items-center justify-center text-muted-foreground md:h-full">
              <MessageCircle className="mb-2 h-10 w-10" />
              <p className="text-sm">Select a conversation to start chatting.</p>
            </div>
          )}
        </div>

        {/* ── Profile panel (desktop lg+) ───────────────────
            Mirrors the support team's pattern so a buyer who initiates
            a shop DM has their userName/email/role/avatar visible to the
            seller as soon as the thread is opened. Visible at lg+ since
            the grid only fits the third column comfortably there; at md
            it stacks below the chat. */}
        {selected && (
          <div className="border-t border-border bg-muted/30 p-5 lg:hidden">
            <ProfilePanel
              other={other}
              selected={selected}
              threadMessages={threadMessages}
              images={images}
              contactThreads={contactThreads}
              onPickThread={(c) => {
                setSelected(c);
                dispatch(setActiveConversation(c));
              }}
            />
          </div>
        )}
        {selected && (
          <div className="hidden border-l border-border bg-muted/30 p-5 lg:block overflow-y-auto">
            <ProfilePanel
              other={other}
              selected={selected}
              threadMessages={threadMessages}
              images={images}
              contactThreads={contactThreads}
              onPickThread={(c) => {
                setSelected(c);
                dispatch(setActiveConversation(c));
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/* Profile card factored out so the same JSX serves both the right-rail
   (lg+ inside the grid) and the stacked block below the chat (sm/md).
   Without this the buyer's profile (avatar/email/role/messages) was
   invisible on any viewport narrower than the lg breakpoint — including
   most laptops nested inside the shopping account container. */
function ProfilePanel({ other, selected, threadMessages, images, contactThreads = [], onPickThread }) {
  return (
    <>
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

      {/* History across orders / shop / support with THIS contact. One row per
          existing thread, sorted most-recent first. Picking any reuses that
          thread (no new conversation is created) — so a seller who's chatted
          with the same buyer across 3 orders sees all 3 here and can jump
          between them without leaving the panel. */}
      {contactThreads.length > 1 && (
        <div className="mt-6">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase text-muted-foreground">
            <History className="h-3.5 w-3.5" />
            Previous conversations ({contactThreads.length})
          </p>
          <ul className="space-y-1.5">
            {contactThreads.map((c) => {
              const isOpen = selected?._id === c._id;
              return (
                <li key={c._id}>
                  <button
                    type="button"
                    onClick={() => onPickThread?.(c)}
                    className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                      isOpen
                        ? "border-blue-500/40 bg-blue-50 dark:bg-blue-500/10"
                        : "border-border bg-background hover:bg-muted"
                    }`}
                  >
                    <p className="truncate text-xs font-bold text-foreground">
                      {c.title || c.context}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {c.lastMessage || "No messages yet"}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">
                      {fmtListTime(c.lastMessageAt)}
                      {c.unread > 0 ? ` · ${c.unread} unread` : ""}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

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
    </>
  );
}