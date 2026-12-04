import { useState } from "react";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import {
    Bell,
    ChartNoAxesCombined,
    ChevronDown,
    CircleAlert,
    LayoutDashboard,
    MapPinned,
    Search,
    Settings,
    Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import FleetViews from "./pages/FleetViews";

type PageView = "dashboard" | "vehicles" | "geofences" | "alerts" | "violations" | "reports" | "settings";

const navigation: Array<{ label: string; path: string; view: PageView; icon: LucideIcon }> = [
    { label: "Dashboard", path: "/", view: "dashboard", icon: LayoutDashboard },
    { label: "Vehicles", path: "/vehicles", view: "vehicles", icon: Truck },
    { label: "Geofences", path: "/geofences", view: "geofences", icon: MapPinned },
    { label: "Alerts", path: "/alerts", view: "alerts", icon: Bell },
    { label: "Violations", path: "/violations", view: "violations", icon: CircleAlert },
    { label: "Reports", path: "/reports", view: "reports", icon: ChartNoAxesCombined },
    { label: "Settings", path: "/settings", view: "settings", icon: Settings },
];

const pageTitles: Record<string, string> = {
    "/": "Geofence Control Center", "/vehicles": "Vehicles", "/geofences": "Geofences",
    "/alerts": "Alerts", "/violations": "Violation History", "/reports": "Reports", "/settings": "Settings",
};

function AppShell() {
    const location = useLocation();
    const [search, setSearch] = useState("");

    return (
        <div className="app-frame">
            <header className="global-header">
                <Link to="/" className="brand" aria-label="FleetTrack dashboard">
                    <span className="brand-mark"><Truck size={20} strokeWidth={2.5} /></span>
                    <span>Fleet<span>Track</span></span>
                </Link>
                <label className="global-search">
                    <Search size={17} />
                    <input aria-label="Search vehicles, geofences, or locations" placeholder="Search vehicles, geofences, or locations..." value={search} onChange={(event) => setSearch(event.target.value)} />
                </label>
                <div className="header-actions">
                    <button className="icon-button notification-button" type="button" aria-label="Notifications"><Bell size={20} /><span className="notification-dot" /></button>
                    <button className="profile-button" type="button"><span className="avatar">JD</span><span className="profile-copy"><strong>John Doe</strong><small>Fleet Manager</small></span><ChevronDown size={16} /></button>
                </div>
            </header>

            <aside className="sidebar">
                <nav aria-label="Main navigation" className="side-nav">
                    {navigation.map(({ label, path, icon: Icon }) => (
                        <Link key={path} to={path} className={`nav-link${location.pathname === path ? " active" : ""}`} aria-current={location.pathname === path ? "page" : undefined} title={label}>
                            <Icon size={19} strokeWidth={2} /><span>{label}</span>
                        </Link>
                    ))}
                </nav>
                <div className="system-status"><span className="online-dot" /><div><strong>System Online</strong><small>All services operational</small></div></div>
            </aside>

            <main className="main-content">
                <div className="page-heading">
                    <div><p className="eyebrow">Fleet monitoring</p><h1>{pageTitles[location.pathname] || "FleetTrack"}</h1></div>
                    <div className="page-tools"><span className="current-date">Mon, Nov 15, 2026&nbsp;&nbsp; 5:54 PM</span><select aria-label="Time range" defaultValue="24h"><option value="24h">Last 24 hours</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option></select></div>
                </div>
                <Outlet />
            </main>
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<AppShell />}>
                    <Route index element={<FleetViews view="dashboard" />} />
                    {navigation.slice(1).map(({ path, view }) => <Route key={path} path={path.slice(1)} element={<FleetViews view={view} />} />)}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
