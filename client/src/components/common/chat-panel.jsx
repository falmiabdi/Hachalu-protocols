import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Send, MessageCircle } from "lucide-react";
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
  receiveMessage,
  clearActiveConversation,
  setActiveConversation,
} from "@/store/chat/chat-slice";
import { getSocket } from "@/lib/socket";

/**
 * ChatPanel — self-contained real-time chat for a given context.
 *
 * Props:
 *   context: { context: "order", orderId, subOrderId } | { context: "job", jobId }
 *
 * On mount it find-or-creates the conversation, loads history, joins the
 * socket room, and live-appends incoming messages.
 */
export function ChatPanel({ context, conversation: presetConversation }) {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const { activeConversation, messages, isLoading } = useSelector((s) => s.chat);
  const [draft, setDraft] = useState("");
  const bottomRef = useRef(null);
  const conversationId = activeConversation?._id;

  // Resolve the conversation: either create/find by context, or use a preset
  // (admin inbox passes an already-loaded conversation).
  useEffect(() => {
    if (presetConversation) {
      dispatch(setActiveConversation(presetConversation));
    } else if (context) {
      dispatch(openConversation(context));
    }
    return () => {
      dispatch(clearActiveConversation());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(context), presetConversation?._id]);

  // Once we have a conversation: load history, join room, subscribe to live msgs
  useEffect(() => {
    if (!conversationId) return;
    dispatch(fetchMessages(conversationId));

    const socket = getSocket();
    socket.emit("conversation:join", conversationId);

    const handler = (msg) => dispatch(receiveMessage(msg));
    socket.on("message:new", handler);

    return () => {
      socket.emit("conversation:leave", conversationId);
      socket.off("message:new", handler);
    };
  }, [conversationId, dispatch]);

  // Auto-scroll to newest
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !conversationId) return;
    dispatch(sendMessage({ conversationId, text }));
    setDraft("");
  };

  const myId = user?.id || user?._id;

  return (
    <div className="flex h-[28rem] flex-col rounded-lg border bg-white">
      {/* Participants header */}
      <div className="border-b bg-slate-50 px-4 py-2.5">
        <p className="text-sm font-semibold text-slate-800">
          {activeConversation?.title || "Conversation"}
        </p>
        <p className="text-xs text-slate-500">
          {(activeConversation?.participants || [])
            .map((p) => p.user?.userName || p.role)
            .join(" · ")}
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {isLoading && messages.length === 0 ? (
          <p className="text-center text-sm text-slate-400">Loading…</p>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-slate-400">
            <MessageCircle className="mb-2 h-8 w-8" />
            <p className="text-sm">No messages yet. Say hello 👋</p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = (m.sender?._id || m.sender)?.toString() === myId?.toString();
            return (
              <div
                key={m._id}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                    mine
                      ? "rounded-br-sm bg-blue-600 text-white"
                      : "rounded-bl-sm bg-slate-100 text-slate-800"
                  }`}
                >
                  {!mine && (
                    <p className="mb-0.5 text-[11px] font-semibold text-blue-700">
                      {m.senderName || m.senderRole}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSend} className="flex items-center gap-2 border-t p-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message…"
          disabled={!conversationId}
          className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!draft.trim() || !conversationId}
          className="rounded-full bg-blue-600 hover:bg-blue-700"
        >
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}

/**
 * ChatDialog — a button that opens ChatPanel inside a modal.
 * Mounts ChatPanel only while open so sockets are scoped to use.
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
        className={`gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50 ${triggerClassName}`}
      >
        <MessageCircle className="h-4 w-4" />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md p-0">
          <DialogHeader className="px-4 pt-4">
            <DialogTitle className="text-base">Messages</DialogTitle>
          </DialogHeader>
          <div className="px-4 pb-4">
            {open && <ChatPanel context={context} />}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default ChatPanel;
