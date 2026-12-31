import React from "react";
import {
    Add,
    Business,
    History,
    LockOpen,
    MonitorHeartOutlined,
    NotificationsNone,
    SettingsSuggest,
    Shield,
} from "components/ui/icons";
import pl from "../../../i18n/translate";
import PlatformOwnersPanel from "../accounts/PlatformOwnersPanel";
import PlatformAuditPanel from "../audit/PlatformAuditPanel";
import SystemPanel, {SystemTab} from "../system/SystemPanel";
import TenantHealthPanel, {TenantHealthSection} from "../system/TenantHealthPanel";
import {Tenant} from "../../Tenants/model/Tenant";
import {logoutPlatformOwner} from "../auth/PlatformOwnerSession";
import {clearAnnouncementDismissal} from "../../Announcements/announcementStorage";
import AnnouncementsPanel from "../announcements/AnnouncementsPanel";

type SuperAdminArea = "tenants" | "tenantHealth" | "features" | "access" | "audit" | "announcements";

const NO_TENANTS: Tenant[] = [];

const areaTitle = (area: SuperAdminArea) => ({
    tenants: pl.superAdmin.layout.title,
    tenantHealth: pl.superAdmin.tenantHealth.title,
    features: pl.superAdmin.system.title,
    access: pl.superAdmin.owners.title,
    audit: pl.superAdmin.audit.title,
    announcements: pl.superAdmin.announcements.title,
})[area];

type SuperAdminLayoutProps = {
    children: React.ReactNode;
    error?: string;
    onCreate: () => void;
    tenants?: Tenant[];
    onTenantSaved?: (tenant: Tenant) => void;
    onOpenTenant?: (tenantId: string, section?: TenantHealthSection) => void;
};

function SuperAdminLayout({children, error, onCreate, tenants, onTenantSaved, onOpenTenant}: SuperAdminLayoutProps) {
    const [activeArea, setActiveArea] = React.useState<SuperAdminArea>("tenants");
    const [systemTab, setSystemTab] = React.useState<SystemTab>("features");
    const openSystem = (tab: SystemTab) => {
        setSystemTab(tab);
        setActiveArea("features");
    };
    const openTenant = (tenantId: string, section?: TenantHealthSection) => {
        onOpenTenant?.(tenantId, section);
        setActiveArea("tenants");
    };
    const logout = async () => {
        clearAnnouncementDismissal();
        try {
            await logoutPlatformOwner();
        } finally {
            window.location.assign("/super-admin/login");
        }
    };

    return (
        <main className="super-admin-app">
            <aside className="super-admin-sidebar">
                <div className="super-admin-brand">
                    <span><Shield fontSize="small"/></span>
                    <strong>{pl.superAdmin.brand}</strong>
                </div>

                <nav className="super-admin-nav" aria-label={pl.superAdmin.navigationLabel}>
                    <button className={`super-admin-nav-item${activeArea === "tenants" ? " super-admin-nav-item-active" : ""}`} onClick={() => setActiveArea("tenants")} type="button">
                        <Business fontSize="small"/>
                        <span>{pl.superAdmin.nav.tenants}</span>
                    </button>
                    <button className={`super-admin-nav-item${activeArea === "tenantHealth" ? " super-admin-nav-item-active" : ""}`} onClick={() => setActiveArea("tenantHealth")} type="button">
                        <MonitorHeartOutlined fontSize="small"/>
                        <span>{pl.superAdmin.nav.tenantHealth}</span>
                    </button>
                    <button className={`super-admin-nav-item${activeArea === "features" ? " super-admin-nav-item-active" : ""}`} onClick={() => openSystem("features")} type="button">
                        <SettingsSuggest fontSize="small"/>
                        <span>{pl.superAdmin.nav.features}</span>
                    </button>
                    <button className={`super-admin-nav-item${activeArea === "access" ? " super-admin-nav-item-active" : ""}`} onClick={() => setActiveArea("access")} type="button">
                        <LockOpen fontSize="small"/>
                        <span>{pl.superAdmin.nav.access}</span>
                    </button>
                    <button className={`super-admin-nav-item${activeArea === "audit" ? " super-admin-nav-item-active" : ""}`} onClick={() => setActiveArea("audit")} type="button">
                        <History fontSize="small"/>
                        <span>{pl.superAdmin.nav.audit}</span>
                    </button>
                    <button className={`super-admin-nav-item${activeArea === "announcements" ? " super-admin-nav-item-active" : ""}`} onClick={() => setActiveArea("announcements")} type="button">
                        <NotificationsNone fontSize="small"/>
                        <span>{pl.superAdmin.nav.announcements}</span>
                    </button>
                </nav>
            </aside>

            <section className="super-admin-workspace">
                <header className="super-admin-topbar">
                    <div>
                        <span className="super-admin-kicker">{pl.superAdmin.layout.kicker}</span>
                        <h1>{areaTitle(activeArea)}</h1>
                    </div>
                    <div className="super-admin-topbar-actions">
                        {error ? <span className="super-admin-offline">{pl.superAdmin.layout.offline}</span> : null}
                        <button className="super-admin-icon-button" type="button" aria-label={pl.superAdmin.layout.notifications}>
                            <NotificationsNone fontSize="small"/>
                        </button>
                        <button className="super-admin-secondary-button" onClick={logout} type="button">
                            {pl.superAdmin.layout.logout}
                        </button>
                        {activeArea === "tenants" ? <button className="super-admin-primary-button" onClick={onCreate} type="button"><Add fontSize="small"/><span>{pl.superAdmin.layout.newTenant}</span></button> : null}
                    </div>
                </header>

                {activeArea === "tenants" ? children : (
                    <section className="super-admin-module-panel">
                        {activeArea === "tenantHealth" ? (
                            <TenantHealthPanel onOpenDeadLetters={() => openSystem("deadLetters")} onOpenTenant={openTenant} tenants={tenants || NO_TENANTS}/>
                        ) : null}
                        {activeArea === "features" ? <SystemPanel initialTab={systemTab} onTenantSaved={onTenantSaved} tenants={tenants}/> : null}
                        {activeArea === "access" ? <PlatformOwnersPanel/> : null}
                        {activeArea === "audit" ? <PlatformAuditPanel/> : null}
                        {activeArea === "announcements" ? <AnnouncementsPanel tenants={tenants}/> : null}
                    </section>
                )}
            </section>
        </main>
    );
}

export default SuperAdminLayout;
