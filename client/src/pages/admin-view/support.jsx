import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchConversations } from "@/store/chat/chat-slice";
import { ChatPanel } from "@/components/common/chat-panel";
import { MessageCircle, LifeBuoy } from "lucide-react";

export default function AdminSupport() {
  const dispatch = useDispatch();
  const { conversations } = useSelector((s) => s.chat);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  // Only the support threads belong in this inbox.
  const supportThreads = (conversations || []).filter((c) => c.context === "support");

  return (
    <div className="animate-fade-in p-6">
      <div className="mb-6 flex items-center gap-2 border-b border-gray-100 pb-4">
        <LifeBuoy className="h-6 w-6 text-blue-600" />
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Support Inbox</h1>
          <p className="text-xs font-semibold text-slate-400">
            Reply to customer help requests in real time.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        {/* Threads list */}
        <div className="space-y-2">
          {supportThreads.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
              No support conversations yet.
            </div>
          ) : (
            supportThreads.map((c) => {
              const customer = c.participants?.find(
                (p) => p.role !== "admin" && p.role !== "superadmin"
              );
              const active = selected?._id === c._id;
              return (
                <button
                  key={c._id}
                  onClick={() => setSelected(c)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                    active ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">
                      {customer?.user?.userName || c.title || "Customer"}
                    </p>
                    <p className="truncate text-xs text-slate-500">{c.lastMessage || "No messages yet"}</p>
                  </div>
                  {c.unread > 0 && (
                    <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {c.unread}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Active thread */}
        <div>
          {selected ? (
            <ChatPanel conversation={selected} />
          ) : (
            <div className="flex h-[28rem] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-slate-400">
              <MessageCircle className="mb-2 h-10 w-10" />
              <p className="text-sm">Select a conversation to reply.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
