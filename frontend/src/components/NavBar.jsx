import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", roles: null },
  { to: "/assets", label: "Assets", roles: ["maintenance_admin", "operations_manager", "platform_manager", "technician", "vendor"] },
  { to: "/work-orders", label: "Work Orders", roles: ["maintenance_admin", "operations_manager", "platform_manager", "technician"] },
  { to: "/ai-review", label: "AI Review", roles: ["maintenance_admin", "operations_manager", "platform_manager"] },
  { to: "/courses", label: "Courses", roles: null },
  { to: "/support", label: "Support", roles: null },
  { to: "/audit-log", label: "Audit Log", roles: ["platform_manager", "maintenance_admin", "operations_manager"] },
];

export default function NavBar() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || hasRole(...item.roles));

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
        <div className="flex items-center gap-6">
          <span className="font-semibold text-brand-700 text-sm whitespace-nowrap">Asset Reliability Suite</span>
          <nav className="hidden md:flex gap-1" aria-label="Main navigation">
            {visibleItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-md text-sm font-medium ${
                    isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600 hidden sm:inline">
            {user.name} <span className="text-slate-400">({user.roles.join(", ")})</span>
          </span>
          <button
            className="btn-secondary text-xs"
            onClick={() => {
              logout();
              navigate("/login");
            }}
          >
            Sign out
          </button>
        </div>
      </div>
      <nav className="md:hidden flex gap-1 overflow-x-auto px-4 pb-2" aria-label="Main navigation mobile">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
