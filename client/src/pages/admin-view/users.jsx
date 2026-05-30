import React, { useState } from "react";
import { Users, Search, UserMinus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function AdminUsers() {
  const [users, setUsers] = useState([
    { id: 1, name: "Abebe Kebede", email: "abebe@example.com", registeredAt: "2026-05-15", status: "active" },
    { id: 2, name: "Helen Tadesse", email: "helen@example.com", registeredAt: "2026-05-18", status: "active" }
  ]);

  return (
    <div className="space-y-6 animate-fade-in p-6">
      <div className="pb-4 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#171e2b] tracking-tight">Customer Accounts</h1>
          <p className="text-gray-400 font-semibold text-xs mt-1">Manage registered buyers and student accounts.</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input placeholder="Search users..." className="pl-9" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {users.map((user) => (
          <Card key={user.id} className="overflow-hidden border border-gray-100 bg-white rounded-xl shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-6 flex flex-row items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-slate-100 text-slate-600 rounded-full">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-[#171e2b]">{user.name}</h3>
                  <p className="text-xxs text-gray-400 font-semibold mt-1">{user.email} • Joined {user.registeredAt}</p>
                </div>
              </div>
              <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700 hover:bg-red-50">
                <UserMinus className="w-4 h-4 mr-2" /> Suspend
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default AdminUsers;
