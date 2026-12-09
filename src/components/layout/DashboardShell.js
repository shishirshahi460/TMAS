"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import BottomNav from "./BottomNav";

export default function DashboardShell({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-neutral-50">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <Navbar onMenuClick={() => setOpen(true)} />
        <main className="p-4 sm:p-6 pb-28 lg:pb-6">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}