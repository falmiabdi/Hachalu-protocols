import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Users,
  Search,
  Ban,
  RotateCcw,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  UserCheck,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import {
  fetchAllUsers,
  updateUserRole,
  setUserBan,
  resetUserPassword,
  deleteUser,
  fetchPendingBadges,
  reviewBadge,
} from "@/store/admin/users-slice";

const ROLES = ["user", "seller", "delivery_agent", "admin", "superadmin"];

function UsersTab() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { users, isLoading } = useSelector((s) => s.adminUsers);
  const [search, setSearch] = useState("");

  useEffect(() => {
    dispatch(fetchAllUsers());
  }, [dispatch]);

  const runSearch = (e) => {
    e?.preventDefault();
    dispatch(fetchAllUsers(search ? { search } : {}));
  };

  const handleBan = async (u) => {
    try {
      await dispatch(setUserBan({ userId: u._id, isBanned: !u.isBanned })).unwrap();
      toast({ title: u.isBanned ? "User reinstated" : "User suspended" });
    } catch (err) {
      toast({ title: "Action failed", variant: "destructive", description: err.message });
    }
  };

  const handleRole = async (u, role) => {
    try {
      await dispatch(updateUserRole({ userId: u._id, role })).unwrap();
      toast({ title: `Role set to ${role}` });
    } catch (err) {
      toast({ title: "Failed to change role", variant: "destructive", description: err.message });
    }
  };

  const handleReset = async (u) => {
    try {
      const res = await dispatch(resetUserPassword(u._id)).unwrap();
      toast({
        title: "Temporary password generated",
        description: res.data?.tempPassword,
      });
    } catch (err) {
      toast({ title: "Reset failed", variant: "destructive", description: err.message });
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Delete ${u.userName}? This cannot be undone.`)) return;
    try {
      await dispatch(deleteUser(u._id)).unwrap();
      toast({ title: "User deleted" });
    } catch (err) {
      toast({ title: "Delete failed", variant: "destructive", description: err.message });
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={runSearch} className="relative w-full md:w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email…"
          className="pl-9"
        />
      </form>

      {isLoading ? (
        <p className="text-sm text-slate-400">Loading users…</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-slate-400">No users found.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {users.map((u) => (
            <Card key={u._id} className="border border-slate-100 bg-white">
              <CardContent className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <div className={`rounded-full p-2.5 ${u.isBanned ? "bg-red-50 text-red-500" : "bg-slate-100 text-slate-600"}`}>
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{u.userName}</h3>
                      {u.isBanned && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase text-red-600">
                          Suspended
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold text-slate-400">{u.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    onChange={(e) => handleRole(u, e.target.value)}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  <Button size="sm" variant="ghost" className="text-slate-600 hover:bg-slate-100" onClick={() => handleReset(u)}>
                    <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reset
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className={u.isBanned ? "text-emerald-600 hover:bg-emerald-50" : "text-amber-600 hover:bg-amber-50"}
                    onClick={() => handleBan(u)}
                  >
                    {u.isBanned ? <UserCheck className="mr-1 h-3.5 w-3.5" /> : <Ban className="mr-1 h-3.5 w-3.5" />}
                    {u.isBanned ? "Reinstate" : "Suspend"}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-red-500 hover:bg-red-50" onClick={() => handleDelete(u)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function BadgeReviewTab() {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { pendingBadges } = useSelector((s) => s.adminUsers);

  useEffect(() => {
    dispatch(fetchPendingBadges());
  }, [dispatch]);

  const handleReview = async (agentId, badgeType, status) => {
    try {
      await dispatch(reviewBadge({ agentId, badgeType, status })).unwrap();
      toast({ title: `Badge ${status}` });
      dispatch(fetchPendingBadges());
    } catch (err) {
      toast({ title: "Review failed", variant: "destructive", description: err.message });
    }
  };

  const rows = pendingBadges.flatMap((agent) =>
    (agent.deliveryInfo?.verificationBadges || [])
      .filter((b) => b.status === "pending")
      .map((b) => ({ agent, badge: b }))
  );

  return (
    <div className="space-y-3">
      {rows.length === 0 ? (
        <p className="text-sm text-slate-400">No pending badge requests.</p>
      ) : (
        rows.map(({ agent, badge }) => (
          <Card key={`${agent._id}-${badge.badgeType}`} className="border border-slate-100 bg-white">
            <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-50 p-2.5 text-blue-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {agent.userName}{" "}
                    <span className="text-blue-600">· {badge.badgeType}</span>
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-400">{agent.email}</p>
                  {badge.documentUrl && (
                    <a
                      href={badge.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-semibold text-blue-600 underline"
                    >
                      View document
                    </a>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => handleReview(agent._id, badge.badgeType, "approved")}
                >
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-500 hover:bg-red-50"
                  onClick={() => handleReview(agent._id, badge.badgeType, "rejected")}
                >
                  <XCircle className="mr-1 h-3.5 w-3.5" /> Reject
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}

function AdminUsers() {
  const [tab, setTab] = useState("users");

  return (
    <div className="animate-fade-in space-y-6 p-6">
      <div className="border-b border-slate-100 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">User Management</h1>
        <p className="mt-1 text-xs font-semibold text-slate-400">
          Manage accounts, roles, suspensions and delivery-agent verification.
        </p>
      </div>

      <div className="flex gap-2">
        {[
          { key: "users", label: "All Users" },
          { key: "badges", label: "Badge Verification" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              tab === t.key
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "users" ? <UsersTab /> : <BadgeReviewTab />}
    </div>
  );
}

export default AdminUsers;
