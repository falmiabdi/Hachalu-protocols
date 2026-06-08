import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Send,
  MessageCircle,
  Paperclip,
  Reply,
  Pencil,
  Copy,
  Trash2,
  EyeOff,
  X,
  Check,
  CheckCheck,
  FileText,
  Download,
  SmilePlus,
  PackageCheck,
  Truck,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  openConversation,
  fetchMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  reactToMessage,
  receiveMessage,
  applyMessageUpdate,
  applyMessageDelete,
  clearActiveConversation,
  setActiveConversation,
} from "@/store/chat/chat-slice";
import { getSocket } from "@/lib/socket";
import UserAvatar from "@/components/common/user-avatar";
import VerificationBadge from "@/components/common/verification-badge";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "🔥", "🙏", "😮"];
const MAX_FILE = 8 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
const fmtTime = (d) =>
  new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
function dateLabel(d) {
  const date = new Date(d);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(date, today)) return "Today";
  if (same(date, yest)) return "Yesterday";
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}
const prettySize = (n) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * ChatPanel — Telegram-style real-time chat for a given context.
 * Supports text, image/PDF attachments, reply, edit, delete (for everyone /
 * for me), reactions, typing indicator, read receipts and date separators.
 * Styled with theme tokens so it adapts to light/dark mode.
 */
export function ChatPanel({ context, conversation: presetConversation }) {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const { activeConversation, messages, isLoading } = useSelector((s) => s.chat);
  const myId = (user?.id || user?._id)?.toString();

  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState([]); // {url,name,mime,size,kind}
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [typingUsers, setTypingUsers] = useState({}); // userId -> name
  const [reactingId, setReactingId] = useState(null); // message id whose palette is open
  const [lightbox, setLightbox] = useState(null); // { url, name } for the image viewer

  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  const typingStopRef = useRef(null);
  // Direct handle to the text input so the handoff card's "Message agent"
  // CTA can pull the buyer's focus down to the composer (otherwise the
  // input sits off-screen and the buyer thinks they can't reply).
  const composerRef = useRef(null);
  const conversationId = activeConversation?._id;

  // Focus the composer + optionally pre-fill a greeting. Triggered when
  // the buyer clicks "Message agent" on the agent-handoff card.
  const focusComposer = (prefill = "") => {
    const el = composerRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "end" });
    el.focus();
    if (prefill && !draft) setDraft(prefill);
  };

  /* Resolve conversation: preset (admin inbox) or find/create by context. */
  useEffect(() => {
    if (presetConversation) dispatch(setActiveConversation(presetConversation));
    else if (context) dispatch(openConversation(context));
    return () => dispatch(clearActiveConversation());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(context), presetConversation?._id]);

  /* Composer reset: when the active conversation changes, drop the
     half-typed draft, pending attachments, reply quote and any in-progress
     edit from the previous thread. Without this, switching from "Buyer"
     to "Delivery Agent" carried the buyer's draft + reply banner into
     the agent's input field. */
  useEffect(() => {
    setDraft("");
    setAttachments([]);
    setReplyTo(null);
    setEditing(null);
    setReactingId(null);
    setLightbox(null);
    setTypingUsers({});
  }, [conversationId]);

  /* Load history, join room, subscribe to all live events. */
  useEffect(() => {
    if (!conversationId) return;
    dispatch(fetchMessages(conversationId));
    const socket = getSocket();
    socket.emit("conversation:join", conversationId);

    const onNew = (m) => dispatch(receiveMessage(m));
    const onUpdate = (m) => dispatch(applyMessageUpdate(m));
    const onDelete = (p) => dispatch(applyMessageDelete(p));
    const onTyping = ({ conversationId: cid, userId, userName, isTyping }) => {
      if (cid !== conversationId || userId === myId) return;
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (isTyping) next[userId] = userName || "Someone";
        else delete next[userId];
        return next;
      });
    };
    socket.on("message:new", onNew);
    socket.on("message:updated", onUpdate);
    socket.on("message:deleted", onDelete);
    socket.on("typing", onTyping);

    return () => {
      socket.emit("conversation:leave", conversationId);
      socket.off("message:new", onNew);
      socket.off("message:updated", onUpdate);
      socket.off("message:deleted", onDelete);
      socket.off("typing", onTyping);
    };
  }, [conversationId, dispatch, myId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, typingUsers]);

  /* ── Typing emit (debounced stop) ─────────────────────────── */
  const emitTyping = () => {
    if (!conversationId) return;
    const socket = getSocket();
    socket.emit("typing", { conversationId, isTyping: true });
    clearTimeout(typingStopRef.current);
    typingStopRef.current = setTimeout(
      () => socket.emit("typing", { conversationId, isTyping: false }),
      1500
    );
  };

  /* ── Attachments ──────────────────────────────────────────── */
  const handleFiles = async (files) => {
    const picked = Array.from(files || []);
    for (const f of picked) {
      if (!ALLOWED.includes(f.type)) {
        alert(`Unsupported file: ${f.name}. Images and PDF only (no video).`);
        continue;
      }
      if (f.size > MAX_FILE) {
        alert(`${f.name} is larger than 8MB.`);
        continue;
      }
      const url = await fileToDataUrl(f);
      setAttachments((a) => [
        ...a,
        { url, name: f.name, mime: f.type, size: f.size, kind: f.type.startsWith("image/") ? "image" : "file" },
      ]);
    }
  };

  /* ── Send / edit ──────────────────────────────────────────── */
  const handleSend = async (e) => {
    e?.preventDefault();
    const text = draft.trim();
    if (editing) {
      if (!text) return;
      setBusy(true);
      await dispatch(editMessage({ messageId: editing._id, text }));
      setEditing(null);
      setDraft("");
      setBusy(false);
      return;
    }
    if (!text && attachments.length === 0) return;
    if (!conversationId) return;
    setBusy(true);
    await dispatch(
      sendMessage({
        conversationId,
        text,
        attachments,
        replyTo: replyTo?._id || null,
      })
    );
    setDraft("");
    setAttachments([]);
    setReplyTo(null);
    setBusy(false);
    getSocket().emit("typing", { conversationId, isTyping: false });
  };

  const startEdit = (m) => {
    setEditing(m);
    setReplyTo(null);
    setDraft(m.text || "");
  };
  const cancelComposerState = () => {
    setEditing(null);
    setReplyTo(null);
    setDraft("");
  };

  const react = (m, emoji) => {
    setReactingId(null);
    dispatch(reactToMessage({ messageId: m._id, emoji }));
  };
  const copy = (m) => navigator.clipboard?.writeText(m.text || "");
  const delEveryone = (m) => dispatch(deleteMessage({ messageId: m._id, scope: "everyone" }));
  const delForMe = (m) => dispatch(deleteMessage({ messageId: m._id, scope: "me" }));

  const typingNames = Object.values(typingUsers);

  // Map participant userId → user, so each message can show its sender avatar.
  const participantById = useMemo(() => {
    const map = {};
    (activeConversation?.participants || []).forEach((p) => {
      const u = p.user;
      const id = (u?._id || u)?.toString();
      if (id) map[id] = u;
    });
    return map;
  }, [activeConversation]);

  // The "other" participant — drives the header avatar + verification badge.
  const other = (activeConversation?.participants || []).find(
    (p) => (p.user?._id || p.user)?.toString() !== myId
  )?.user;
  // Prefer the other party's real name (buyer userName for shop DMs, admin
  // userName for support replies) over the generic conversation title.
  // Without this, shop-context threads displayed "Shop enquiry" and hid the
  // buyer's identity from the seller — support "looked fine" only because
  // its title already contained the user name ("Support · Jane").
  const headerName = other?.userName || activeConversation?.title || "Conversation";
  const otherAvatar = other?.profilePhoto || other?.sellerInfo?.profileImage || "";

  return (
    <div className="flex h-[30rem] flex-col rounded-lg border border-border bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-muted px-4 py-2.5">
        <UserAvatar src={otherAvatar} name={headerName} size="sm" />
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-sm font-semibold text-foreground">
            {headerName}
            <VerificationBadge user={other} size="sm" />
            {other?.role && (
              <span className="rounded-full bg-background px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">
                {other.role.replace("_", " ")}
              </span>
            )}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {typingNames.length
              ? `${typingNames.join(", ")} typing…`
              : other?.email
                ? other.email
                : (activeConversation?.participants || [])
                    .map((p) => p.user?.userName || p.role)
                    .join(" · ")}
          </p>
        </div>
      </div>

      {/* Delivery materials / logistics banner — only on order chats, and
          only for sellers/delivery agents who actually coordinate the
          shipment. Buyers don't post jobs, so the static "Delivery &
          materials" sign is just clutter for them and is hidden. */}
      {activeConversation?.context === "order" && user?.role !== "user" ? (
        <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-amber-900">
          <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="text-[11px] font-semibold leading-snug">
            <span className="font-bold uppercase tracking-wide">Delivery & materials</span>
            <span className="ml-1 text-amber-800">
              Use this thread to coordinate packaging, pickup timing,
              dimensions and special handling with the buyer and delivery agent.
            </span>
          </div>
        </div>
      ) : null}

      {/* Messages */}
      <div className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {isLoading && messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">Loading…</p>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
            <MessageCircle className="mb-2 h-8 w-8" />
            <p className="text-sm">No messages yet. Say hello 👋</p>
          </div>
        ) : (
          messages.map((m, idx) => {
            const senderId = (m.sender?._id || m.sender)?.toString();
            const mine = senderId === myId;
            const senderUser = participantById[senderId];
            const prev = messages[idx - 1];
            const showDate =
              !prev || dateLabel(prev.createdAt) !== dateLabel(m.createdAt);
            const readByOther = (m.readBy || []).some((r) => (r?._id || r)?.toString() !== myId);

            /* Payment-receipt card — full-width centered block. Shows
               the payer's avatar + name beneath the receipt so the
               recipient (seller / delivery agent) instantly sees who
               paid and how to reach them. */
            if (m.cardData?.kind === "payment-receipt") {
              const card = m.cardData;
              return (
                <div key={m._id}>
                  {showDate && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {dateLabel(m.createdAt)}
                      </span>
                    </div>
                  )}
                  <div className="my-3 flex justify-center">
                    <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-50 shadow-sm">
                      <div className="flex items-center justify-between border-b border-emerald-200 bg-emerald-100/70 px-4 py-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                          <Check className="h-3.5 w-3.5" />
                          Payment received
                        </div>
                        <span className="text-xs font-semibold text-emerald-700">
                          {fmtTime(m.createdAt)}
                        </span>
                      </div>
                      <div className="space-y-3 p-4">
                        <div className="text-center">
                          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                            Amount paid
                          </p>
                          <p className="mt-0.5 text-2xl font-black text-emerald-900">
                            {Number(card.amount || 0).toFixed(2)}{" "}
                            <span className="text-base font-bold">{card.currency || "USD"}</span>
                          </p>
                          {card.paymentMethod ? (
                            <p className="mt-0.5 text-[11px] font-medium uppercase text-emerald-700">
                              via {card.paymentMethod}
                            </p>
                          ) : null}
                        </div>

                        {/* Payer contact card — name + avatar directly beneath
                            the receipt so the seller sees exactly who paid. */}
                        <div className="rounded-xl border border-emerald-200 bg-white p-3">
                          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            From
                          </p>
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              src={card.payerPhoto}
                              name={card.payerName}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-extrabold text-slate-900">
                                {card.payerName || "Buyer"}
                              </p>
                              {card.payerEmail ? (
                                <p className="truncate text-xs font-medium text-slate-600">
                                  {card.payerEmail}
                                </p>
                              ) : null}
                              {card.payerPhone ? (
                                <p className="truncate text-xs font-medium text-slate-600">
                                  📞 {card.payerPhone}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          {card.payerNotes ? (
                            <p className="mt-2 rounded-md bg-slate-50 px-2 py-1.5 text-xs italic text-slate-700">
                              "{card.payerNotes}"
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            /* Agent-handoff card — auto-posted into the order conversation
               when the bilateral delivery contract is fully signed. Shows
               the assigned delivery agent's name, photo, vehicle, contact
               channels (phone + email) and contract reference, so the
               buyer can call/email the agent the moment pickup begins. */
            if (m.cardData?.kind === "agent-handoff") {
              const card = m.cardData;
              return (
                <div key={m._id}>
                  {showDate && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {dateLabel(m.createdAt)}
                      </span>
                    </div>
                  )}
                  <div className="my-3 flex justify-center">
                    <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-blue-200 bg-blue-50 shadow-sm">
                      <div className="flex items-center justify-between border-b border-blue-200 bg-blue-100/70 px-4 py-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Delivery agent assigned
                        </div>
                        <span className="text-xs font-semibold text-blue-700">
                          {fmtTime(m.createdAt)}
                        </span>
                      </div>
                      <div className="space-y-3 p-4">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            src={card.agentPhoto}
                            name={card.agentName}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-slate-900">
                              {card.agentName || "Delivery agent"}
                            </p>
                            <p className="truncate text-[11px] font-semibold uppercase text-blue-700">
                              <Truck className="mr-1 inline h-3 w-3" />
                              {card.vehicleType || "vehicle"}
                              {card.licenseNumber ? ` · Lic ${card.licenseNumber}` : ""}
                            </p>
                          </div>
                        </div>

                        {/* Contact channels — exposed only after both parties
                            signed the contract, satisfying the agent's
                            implicit consent to be reached by the buyer. */}
                        <div className="grid gap-1.5 rounded-xl border border-blue-200 bg-white p-3 text-xs font-medium text-slate-700">
                          {card.agentPhone ? (
                            <a
                              href={`tel:${card.agentPhone}`}
                              className="flex items-center gap-2 hover:text-blue-700"
                            >
                              <Phone className="h-3.5 w-3.5 text-blue-600" />
                              {card.agentPhone}
                            </a>
                          ) : null}
                          {card.agentEmail ? (
                            <a
                              href={`mailto:${card.agentEmail}`}
                              className="flex items-center gap-2 truncate hover:text-blue-700"
                            >
                              <Mail className="h-3.5 w-3.5 text-blue-600" />
                              {card.agentEmail}
                            </a>
                          ) : null}
                          {!card.agentPhone && !card.agentEmail ? (
                            <p className="italic text-slate-500">
                              Use this thread to coordinate — contact details not on file.
                            </p>
                          ) : null}
                        </div>

                        <div className="grid gap-1 text-[11px] font-semibold text-slate-600">
                          {card.pickupAddress ? (
                            <p>📍 Pickup: <span className="font-bold text-slate-800">{card.pickupAddress}</span></p>
                          ) : null}
                          {card.deliveryAddress ? (
                            <p>🏁 Drop-off: <span className="font-bold text-slate-800">{card.deliveryAddress}</span></p>
                          ) : null}
                          {card.estimatedDays ? (
                            <p>⏱ ETA: {card.estimatedDays} day{card.estimatedDays > 1 ? "s" : ""}</p>
                          ) : null}
                          {card.contractRef ? (
                            <p className="mt-1 font-mono text-[10px] text-blue-700">
                              Contract {card.contractRef}
                            </p>
                          ) : null}
                        </div>

                        {card.unreachablePlan ? (
                          <p className="rounded-md bg-amber-50 px-2 py-1.5 text-[11px] italic text-amber-900">
                            If unreachable: {card.unreachablePlan}
                          </p>
                        ) : null}

                        {/* Buyer-only CTA — sellers and the agent themselves
                           don't need it (the agent posts the card, the
                           seller has their own "Message agent" entry in
                           the dispatch panel). For the buyer this is the
                           single most natural follow-up action: "talk to
                           the person carrying my parcel." Clicking it
                           pulls focus to the composer below and pre-fills
                           a greeting they can edit. */}
                        {user?.role !== "delivery_agent" && user?.role !== "seller" ? (
                          <button
                            type="button"
                            onClick={() =>
                              focusComposer(
                                `Hi ${card.agentName || "there"}, `
                              )
                            }
                            className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Message {card.agentName?.split(" ")[0] || "agent"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={m._id}>
                {showDate && (
                  <div className="my-2 flex justify-center">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {dateLabel(m.createdAt)}
                    </span>
                  </div>
                )}

                <div className={`group flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
                  {!mine && (
                    <UserAvatar
                      src={senderUser?.profilePhoto}
                      name={m.senderName || senderUser?.userName || "?"}
                      size="xs"
                      className="mb-1"
                    />
                  )}
                  <div className="relative max-w-[78%]">
                    {/* Hover toolbar */}
                    {!m.deleted && (
                      <div
                        className={`absolute -top-3 z-10 hidden gap-0.5 rounded-full border border-border bg-background p-0.5 shadow-sm group-hover:flex ${
                          mine ? "right-0" : "left-0"
                        }`}
                      >
                        <button title="React" className="rounded-full p-1 hover:bg-muted" onClick={() => setReactingId(reactingId === m._id ? null : m._id)}>
                          <SmilePlus className="h-3.5 w-3.5" />
                        </button>
                        <button title="Reply" className="rounded-full p-1 hover:bg-muted" onClick={() => { setReplyTo(m); setEditing(null); }}>
                          <Reply className="h-3.5 w-3.5" />
                        </button>
                        {mine && m.text && (
                          <button title="Edit" className="rounded-full p-1 hover:bg-muted" onClick={() => startEdit(m)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {m.text && (
                          <button title="Copy" className="rounded-full p-1 hover:bg-muted" onClick={() => copy(m)}>
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button title="Delete for me" className="rounded-full p-1 hover:bg-muted" onClick={() => delForMe(m)}>
                          <EyeOff className="h-3.5 w-3.5" />
                        </button>
                        {mine && (
                          <button title="Delete for everyone" className="rounded-full p-1 text-rose-500 hover:bg-muted" onClick={() => delEveryone(m)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Reaction palette */}
                    {reactingId === m._id && (
                      <div className={`absolute -top-9 z-20 flex gap-1 rounded-full border border-border bg-background px-2 py-1 shadow ${mine ? "right-0" : "left-0"}`}>
                        {QUICK_EMOJIS.map((e) => (
                          <button key={e} className="text-base hover:scale-125 transition-transform" onClick={() => react(m, e)}>
                            {e}
                          </button>
                        ))}
                      </div>
                    )}

                    <div
                      className={`rounded-2xl px-3 py-2 text-sm ${
                        mine
                          ? "rounded-br-sm bg-primary text-primary-foreground"
                          : "rounded-bl-sm bg-muted text-foreground"
                      }`}
                    >
                      {!mine && !m.deleted && (
                        <p className="mb-0.5 text-[11px] font-semibold opacity-80">
                          {m.senderName || m.senderRole}
                        </p>
                      )}

                      {/* Reply quote */}
                      {m.replyTo && !m.deleted && (
                        <div className="mb-1 rounded-md border-l-2 border-current/40 bg-black/10 px-2 py-1 text-[11px] opacity-80">
                          <span className="font-semibold">{m.replyTo.senderName || "Reply"}</span>
                          <p className="line-clamp-2">{m.replyTo.deleted ? "Deleted message" : (m.replyTo.text || "📎 Attachment")}</p>
                        </div>
                      )}

                      {m.deleted ? (
                        <p className="italic opacity-70">🚫 This message was deleted</p>
                      ) : (
                        <>
                          {/* Image attachments */}
                          {(m.attachments || []).some((a) => a.kind === "image") && (
                            <div className="mb-1 grid grid-cols-2 gap-1">
                              {m.attachments.filter((a) => a.kind === "image").map((a, i) => (
                                <button key={i} type="button" onClick={() => setLightbox(a)} title="Click to zoom">
                                  <img src={a.url} alt={a.name} className="h-28 w-full rounded-2xl object-cover transition-transform hover:scale-[1.02]" />
                                </button>
                              ))}
                            </div>
                          )}
                          {/* File attachments */}
                          {(m.attachments || []).filter((a) => a.kind === "file").map((a, i) => (
                            <a key={i} href={a.url} download={a.name} className="mb-1 flex items-center gap-2 rounded-lg bg-black/10 px-2 py-1.5">
                              <FileText className="h-4 w-4 shrink-0" />
                              <span className="flex-1 truncate text-xs">{a.name || "File"}</span>
                              <span className="text-[10px] opacity-70">{prettySize(a.size)}</span>
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          ))}
                          {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                        </>
                      )}

                      {/* meta: time · edited · receipts */}
                      <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] opacity-70">
                        {m.edited && !m.deleted && <span>edited</span>}
                        <span>{fmtTime(m.createdAt)}</span>
                        {mine && !m.deleted && (
                          readByOther ? <CheckCheck className="h-3 w-3 text-sky-300" /> : <Check className="h-3 w-3" />
                        )}
                      </div>
                    </div>

                    {/* Reactions */}
                    {!m.deleted && (m.reactions || []).length > 0 && (
                      <div className={`mt-0.5 flex flex-wrap gap-1 ${mine ? "justify-end" : "justify-start"}`}>
                        {Object.entries(
                          m.reactions.reduce((acc, r) => ((acc[r.emoji] = (acc[r.emoji] || 0) + 1), acc), {})
                        ).map(([emoji, count]) => {
                          const mineReact = m.reactions.some(
                            (r) => r.emoji === emoji && (r.user?._id || r.user)?.toString() === myId
                          );
                          return (
                            <button
                              key={emoji}
                              onClick={() => react(m, emoji)}
                              className={`rounded-full border px-1.5 py-0.5 text-[11px] ${
                                mineReact ? "border-primary bg-primary/10" : "border-border bg-background"
                              }`}
                            >
                              {emoji} {count}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Image lightbox (zoom + download) */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox.url}
            alt={lightbox.name || "image"}
            className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute right-4 top-4 flex gap-2" onClick={(e) => e.stopPropagation()}>
            <a
              href={lightbox.url}
              download={lightbox.name || "image"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              title="Download"
            >
              <Download className="h-4 w-4" />
            </a>
            <button
              onClick={() => setLightbox(null)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Reply / edit banner */}
      {(replyTo || editing) && (
        <div className="flex items-center gap-2 border-t border-border bg-muted px-3 py-1.5 text-xs">
          {editing ? <Pencil className="h-3.5 w-3.5" /> : <Reply className="h-3.5 w-3.5" />}
          <div className="flex-1 truncate">
            <span className="font-semibold">{editing ? "Editing" : `Reply to ${replyTo.senderName || "message"}`}</span>
            <span className="ml-2 text-muted-foreground">{(editing || replyTo).text || "📎 Attachment"}</span>
          </div>
          <button onClick={cancelComposerState} className="rounded-full p-1 hover:bg-background">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Attachment previews */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-border px-3 py-2">
          {attachments.map((a, i) => (
            <div key={i} className="relative">
              {a.kind === "image" ? (
                <img src={a.url} alt={a.name} className="h-14 w-14 rounded-md object-cover" />
              ) : (
                <div className="flex h-14 w-14 flex-col items-center justify-center rounded-md bg-muted text-[9px]">
                  <FileText className="h-5 w-5" />
                  <span className="truncate px-1">{a.name}</span>
                </div>
              )}
              <button
                onClick={() => setAttachments((arr) => arr.filter((_, j) => j !== i))}
                className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-500 p-0.5 text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border p-3">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
          className="hidden"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }}
        />
        <button
          type="button"
          title="Attach image or PDF"
          onClick={() => fileRef.current?.click()}
          disabled={!conversationId || !!editing}
          className="rounded-full p-2 text-muted-foreground hover:bg-muted disabled:opacity-50"
        >
          <Paperclip className="h-4 w-4" />
        </button>
        <input
          ref={composerRef}
          value={draft}
          onChange={(e) => { setDraft(e.target.value); emitTyping(); }}
          placeholder={editing ? "Edit message…" : "Type a message…"}
          disabled={!conversationId}
          className="flex-1 rounded-full border border-border bg-background px-4 py-2 text-sm text-foreground outline-none focus:border-primary"
        />
        <Button
          type="submit"
          size="icon"
          disabled={busy || (!draft.trim() && attachments.length === 0)}
          className="rounded-full"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

/**
 * ChatDialog — a button that opens ChatPanel inside a modal.
 */
export function ChatDialog({ context, label = "Message", triggerClassName = "" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className={`gap-1.5 ${triggerClassName}`}
      >
        <MessageCircle className="h-4 w-4" />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md p-0">
          <DialogHeader className="px-4 pt-4">
            <DialogTitle className="text-base">Messages</DialogTitle>
          </DialogHeader>
          <div className="px-4 pb-4">{open && <ChatPanel context={context} />}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ChatPanel;
