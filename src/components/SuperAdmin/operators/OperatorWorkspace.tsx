import React, {FormEvent, useMemo, useState} from "react";
import {
    AddBusiness,
    AdminPanelSettings,
    AttachMoney,
    Business,
    CheckCircle,
    DevicesOther,
    EditOutlined,
    LocalShipping,
    LockOpen,
    PersonAddAlt,
    Refresh,
    Search,
    SupportAgent,
    SecurityOutlined,
    SettingsSuggest,
    SyncAlt,
    Tune,
    WorkspacePremium,
} from "components/ui/icons";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import Department from "../../../class/depots/Department";
import {User} from "../../Users/model/User";
import {Operator, OperatorDraft, ShippingCapabilities} from "../../Operators/model/Operator";
import pl from "../../../i18n/translate";
import {getOperatorIdValue} from "./operatorPanelUtils";
import OperatorAccessPanel from "./OperatorAccessPanel";
import OperatorAdminActions from "./OperatorAdminActions";
import OperatorDataPanel, {isOperatorDraftDirty, validateOperatorData} from "./OperatorDataPanel";
import OperatorDraftSaveBar from "./OperatorDraftSaveBar";
import OperatorDevicesPanel from "./OperatorDevicesPanel";
import OperatorOnboardingCard from "./OperatorOnboardingCard";
import OperatorPaymentsSwitch from "./OperatorPaymentsSwitch";
import OperatorPrivacyPanel from "./OperatorPrivacyPanel";
import OperatorLimitsFields from "./OperatorLimitsFields";
import OperatorReadModelPanel from "./OperatorReadModelPanel";
import OperatorSectionHeader from "./OperatorSectionHeader";
import OperatorSettingsPanel from "./OperatorSettingsPanel";
import OperatorSubscriptionPanel from "./OperatorSubscriptionPanel";

type OperatorWorkspaceTab = "users"
    | "departments"
    | "couriers"
    | "data"
    | "configuration"
    | "settings"
    | "payments"
    | "access"
    | "subscription"
    | "devices"
    | "readModels"
    | "privacy";

type CapabilityLabel = {
    key: keyof ShippingCapabilities;
    label: string;
    hint: string;
};

type OperatorWorkspaceProps = {
    operator: Operator;
    draft: OperatorDraft;
    users: User[];
    departments: Department[];
    couriers: CourierDto[];
    loading: boolean;
    saving: boolean;
    capabilityLabels: CapabilityLabel[];
    onAddUser: () => void;
    onAddDepartment: () => void;
    onAddCourier: () => void;
    onRefresh: () => void;
    onImpersonate: () => void;
    onSaveConfiguration: () => void;
    onToggleCapability: (key: keyof ShippingCapabilities) => void;
    onUpdateDraft: <K extends keyof OperatorDraft>(key: K, value: OperatorDraft[K]) => void;
    onResetDraft: () => void;
    onChangeStatus: (status: "ACTIVE" | "INACTIVE") => Promise<void>;
    onDataErased?: () => void;
    saveError?: string;
};

const userRoleOrder: User["role"][] = ["SUPERADMIN", "ADMIN", "MANAGER", "USER", "SUPPLIER"];

const initials = (firstName?: string, lastName?: string, fallback = "U") => (
    `${firstName?.trim()[0] || ""}${lastName?.trim()[0] || ""}`.toUpperCase() || fallback
);

const fullName = (firstName?: string, lastName?: string) => `${firstName || ""} ${lastName || ""}`.trim();

const departmentCode = (department: Department) => department.departmentCode?.value || pl.common.dash;
const courierCode = (courier: CourierDto) => courier.supplierCode?.value || pl.common.dash;
const courierDepartment = (courier: CourierDto) => courier.departmentCode?.value || pl.common.dash;

function OperatorWorkspace({
    operator,
    draft,
    users,
    departments,
    couriers,
    loading,
    saving,
    capabilityLabels,
    onAddUser,
    onAddDepartment,
    onAddCourier,
    onRefresh,
    onImpersonate,
    onSaveConfiguration,
    onToggleCapability,
    onUpdateDraft,
    onResetDraft,
    onChangeStatus,
    onDataErased,
    saveError,
}: OperatorWorkspaceProps) {
    const [tab, setTab] = useState<OperatorWorkspaceTab>("users");
    const [userQuery, setUserQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState<User["role"] | "ALL">("ALL");

    const roleCounts = useMemo(() => userRoleOrder
        .map((role) => ({role, count: users.filter((user) => user.role === role).length}))
        .filter((roleCount) => roleCount.count > 0), [users]);

    const visibleUsers = useMemo(() => {
        const normalizedQuery = userQuery.trim().toLowerCase();
        return users
            .filter((user) => roleFilter === "ALL" || user.role === roleFilter)
            .filter((user) => !normalizedQuery || [user.firstName, user.lastName, user.username, user.email, user.departmentCode]
                .some((value) => value?.toLowerCase().includes(normalizedQuery)))
            .sort((left, right) => userRoleOrder.indexOf(left.role) - userRoleOrder.indexOf(right.role)
                || (left.departmentCode || "").localeCompare(right.departmentCode || "")
                || fullName(left.firstName, left.lastName).localeCompare(fullName(right.firstName, right.lastName)));
    }, [roleFilter, userQuery, users]);
    const operatorId = getOperatorIdValue(operator);
    const draftDirty = useMemo(() => isOperatorDraftDirty(operator, draft), [draft, operator]);
    const draftErrors = useMemo(() => validateOperatorData(draft), [draft]);
    const enabledCapabilities = capabilityLabels.filter((capability) => draft.configuration.shippingCapabilities[capability.key]).length;
    const sectionCounts: Partial<Record<OperatorWorkspaceTab, number>> = loading ? {} : {
        users: users.length,
        departments: departments.length,
        couriers: couriers.length,
    };
    const draftSections: OperatorWorkspaceTab[] = ["data", "configuration"];
    const sectionGroups: {label: string; sections: readonly (readonly [OperatorWorkspaceTab, string, typeof Business])[]}[] = [
        {
            label: pl.superAdmin.workspace.groups.structure,
            sections: [
                ["users", pl.superAdmin.workspace.usersTab, AdminPanelSettings],
                ["departments", pl.superAdmin.workspace.departmentsTab, Business],
                ["couriers", pl.superAdmin.workspace.couriersTab, LocalShipping],
            ],
        },
        {
            label: pl.superAdmin.workspace.groups.configuration,
            sections: [
                ["data", pl.superAdmin.workspace.dataTab, EditOutlined],
                ["configuration", pl.superAdmin.workspace.configurationTab, SettingsSuggest],
                ["settings", pl.superAdmin.workspace.settingsTab, Tune],
                ["payments", pl.superAdmin.workspace.paymentsTab, AttachMoney],
                ["subscription", pl.superAdmin.workspace.subscriptionTab, WorkspacePremium],
            ],
        },
        {
            label: pl.superAdmin.workspace.groups.administration,
            sections: [
                ["access", pl.superAdmin.workspace.accessTab, LockOpen],
                ["devices", pl.superAdmin.workspace.devicesTab, DevicesOther],
                ["readModels", pl.superAdmin.workspace.readModelsTab, SyncAlt],
                ["privacy", pl.superAdmin.workspace.privacyTab, SecurityOutlined],
            ],
        },
    ];

    const renderUsers = () => (
        <div className="super-admin-directory-list">
            <OperatorSectionHeader
                actions={<button className="super-admin-primary-button super-admin-compact-button" onClick={onAddUser} type="button"><PersonAddAlt fontSize="small" /><span>{pl.superAdmin.workspace.addUser}</span></button>}
                subtitle={`${visibleUsers.length} / ${users.length} · ${pl.superAdmin.workspace.records}`}
                title={pl.usersManagement.page.listTitle}
            />
            <div className="super-admin-member-toolbar">
                <label className="super-admin-member-search">
                    <Search fontSize="small" />
                    <input
                        aria-label={pl.usersManagement.page.search}
                        onChange={(event) => setUserQuery(event.target.value)}
                        placeholder={pl.usersManagement.page.search}
                        type="search"
                        value={userQuery}
                    />
                </label>
                <div className="super-admin-member-filters" role="group" aria-label={pl.usersManagement.columns.role}>
                    <button
                        aria-pressed={roleFilter === "ALL"}
                        className={roleFilter === "ALL" ? "is-active" : ""}
                        onClick={() => setRoleFilter("ALL")}
                        type="button"
                    >
                        {pl.common.all}<span>{users.length}</span>
                    </button>
                    {roleCounts.map(({role, count}) => (
                        <button
                            aria-pressed={roleFilter === role}
                            className={`super-admin-member-filter-${role.toLowerCase()}${roleFilter === role ? " is-active" : ""}`}
                            key={role}
                            onClick={() => setRoleFilter(role)}
                            type="button"
                        >
                            {pl.usersManagement.roles[role] || role}<span>{count}</span>
                        </button>
                    ))}
                </div>
            </div>
            <div className="super-admin-directory-table super-admin-member-table">
                <div className="super-admin-directory-row super-admin-directory-head">
                    <span>{pl.usersManagement.columns.user}</span><span>{pl.usersManagement.columns.role}</span><span>{pl.usersManagement.columns.department}</span><span>{pl.usersManagement.columns.email}</span>
                </div>
                {visibleUsers.map((user) => (
                    <div className="super-admin-directory-row" key={String(user.userId?.value)}>
                        <span className="super-admin-member-person">
                            <span className={`super-admin-member-avatar super-admin-member-avatar-${user.role.toLowerCase()}`}>{initials(user.firstName, user.lastName)}</span>
                            <span className="super-admin-member-name">
                                <strong>{fullName(user.firstName, user.lastName) || user.username}</strong>
                                <small>@{user.username}</small>
                            </span>
                        </span>
                        <span className={`super-admin-member-role super-admin-member-role-${user.role.toLowerCase()}`}>{pl.usersManagement.roles[user.role] || user.role}</span>
                        <span className="super-admin-member-department"><Business fontSize="small" />{user.departmentCode || pl.common.dash}</span>
                        <span className="super-admin-member-email" title={user.email}>{user.email || pl.common.dash}</span>
                    </div>
                ))}
                {!loading && !visibleUsers.length ? <div className="super-admin-directory-empty">{pl.usersManagement.page.empty}</div> : null}
            </div>
        </div>
    );

    const renderDepartments = () => (
        <div className="super-admin-directory-list">
            <OperatorSectionHeader
                actions={<button className="super-admin-primary-button super-admin-compact-button" onClick={onAddDepartment} type="button"><AddBusiness fontSize="small" /><span>{pl.superAdmin.workspace.addDepartment}</span></button>}
                subtitle={`${departments.length} · ${pl.superAdmin.workspace.records}`}
                title={pl.departments.page.listTitle}
            />
            <div className="super-admin-directory-table">
                <div className="super-admin-directory-row super-admin-directory-head">
                    <span>{pl.departments.columns.code}</span><span>{pl.departments.columns.city}</span><span>{pl.departments.columns.departmentType}</span><span>{pl.departments.columns.status}</span>
                </div>
                {departments.map((department) => (
                    <div className="super-admin-directory-row" key={String(department.departmentId)}>
                        <span className="super-admin-directory-code"><Business fontSize="small" />{departmentCode(department)}</span>
                        <span>{department.address?.city || pl.common.dash}</span>
                        <span>{pl.departments.type[department.departmentType as keyof typeof pl.departments.type] || department.departmentType || pl.common.dash}</span>
                        <span className="super-admin-directory-status"><CheckCircle fontSize="small" />{pl.departments.status[department.status as keyof typeof pl.departments.status] || department.status || pl.common.dash}</span>
                    </div>
                ))}
                {!loading && !departments.length ? <div className="super-admin-directory-empty">{pl.departments.page.empty}</div> : null}
            </div>
        </div>
    );

    const renderCouriers = () => (
        <div className="super-admin-directory-list">
            <OperatorSectionHeader
                actions={<button className="super-admin-primary-button super-admin-compact-button" onClick={onAddCourier} type="button"><LocalShipping fontSize="small" /><span>{pl.superAdmin.workspace.addCourier}</span></button>}
                subtitle={`${couriers.length} · ${pl.superAdmin.workspace.records}`}
                title={pl.couriers.page.listTitle}
            />
            <div className="super-admin-directory-table">
                <div className="super-admin-directory-row super-admin-directory-head">
                    <span>{pl.couriers.fields.firstName}</span><span>{pl.couriers.create.fields.supplierCode}</span><span>{pl.couriers.fields.department}</span><span>{pl.couriers.columns.status}</span>
                </div>
                {couriers.map((courier) => (
                    <div className="super-admin-directory-row" key={courierCode(courier)}>
                        <span className="super-admin-member-person"><span className="super-admin-member-avatar super-admin-member-avatar-supplier">{initials(courier.firstName, courier.lastName, "K")}</span><span className="super-admin-member-name"><strong>{fullName(courier.firstName, courier.lastName) || pl.common.dash}</strong><small>{courier.telephoneNumber || pl.common.dash}</small></span></span>
                        <span className="super-admin-directory-tag">{courierCode(courier)}</span>
                        <span className="super-admin-member-department"><Business fontSize="small" />{courierDepartment(courier)}</span>
                        <span className="super-admin-directory-status"><CheckCircle fontSize="small" />{pl.couriers.status[courier.status as keyof typeof pl.couriers.status] || courier.status || pl.common.dash}</span>
                    </div>
                ))}
                {!loading && !couriers.length ? <div className="super-admin-directory-empty">{pl.couriers.page.empty}</div> : null}
            </div>
        </div>
    );

    const submitConfiguration = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (draftDirty && !draftErrors.length && !saving) {
            onSaveConfiguration();
        }
    };

    const renderConfiguration = () => (
        <form className="super-admin-configuration-workspace" onSubmit={submitConfiguration}>
            <OperatorSectionHeader
                subtitle={pl.superAdmin.workspace.featuresEnabled
                    .replace("{count}", String(enabledCapabilities))
                    .replace("{total}", String(capabilityLabels.length))}
                title={pl.superAdmin.editor.featuresTitle}
            />
            <fieldset className="super-admin-data-section">
                <legend>{pl.superAdmin.editor.featuresSubtitle}</legend>
                <div className="super-admin-feature-toggles">
                    {capabilityLabels.map((capability) => {
                        const enabled = Boolean(draft.configuration.shippingCapabilities[capability.key]);
                        return (
                            <button
                                aria-checked={enabled}
                                className={`super-admin-feature-toggle${enabled ? " is-enabled" : ""}`}
                                key={capability.key}
                                onClick={() => onToggleCapability(capability.key)}
                                role="switch"
                                type="button"
                            >
                                <span className="super-admin-feature-toggle-text"><strong>{capability.label}</strong><small>{capability.hint}</small></span>
                                <span aria-hidden="true" className="super-admin-switch"><span /></span>
                            </button>
                        );
                    })}
                </div>
            </fieldset>
            <OperatorLimitsFields draft={draft} onUpdateDraft={onUpdateDraft} />
            <OperatorDraftSaveBar dirty={draftDirty} onReset={onResetDraft} saving={saving} validationErrors={draftErrors} />
        </form>
    );

    return (
        <article className="super-admin-panel super-admin-operator-workspace">
            <div className="super-admin-workspace-heading">
                <div className="super-admin-workspace-identity">
                    <span className="super-admin-workspace-avatar">{operator.companyName.slice(0, 2).toUpperCase()}</span>
                    <div>
                        <h2>{operator.companyName}<span className={`super-admin-status ${operator.status === "ACTIVE" ? "is-active" : "is-inactive"}`}>{operator.status === "ACTIVE" ? pl.superAdmin.editor.active : pl.superAdmin.editor.inactive}</span></h2>
                        <p>#{operatorId} · {operator.contactEmail || pl.common.dash}</p>
                    </div>
                </div>
                <div className="super-admin-workspace-heading-side">
                    <button className="super-admin-secondary-button super-admin-compact-button super-admin-impersonate-button" onClick={onImpersonate} type="button"><SupportAgent fontSize="small" /><span>{pl.superAdmin.impersonation.action}</span></button>
                    <OperatorAdminActions
                        active={operator.status === "ACTIVE"}
                        departments={departments}
                        key={operatorId}
                        onImpersonate={onImpersonate}
                        onOpenTab={setTab}
                        operatorId={operatorId}
                        operatorName={operator.companyName}
                    />
                    <button aria-label={pl.superAdmin.workspace.refresh} className="super-admin-icon-button" onClick={onRefresh} title={pl.superAdmin.workspace.refresh} type="button"><Refresh fontSize="small" /></button>
                </div>
            </div>

            <OperatorOnboardingCard
                key={operatorId}
                onAddCourier={onAddCourier}
                onAddDepartment={onAddDepartment}
                onAddUser={onAddUser}
                onImpersonate={onImpersonate}
                operatorId={operatorId}
                refreshKey={users.length + departments.length + couriers.length}
            />

            <div className="super-admin-workspace-body">
                <nav aria-label={pl.superAdmin.workspace.sectionsLabel} className="super-admin-section-nav" role="tablist" aria-orientation="vertical">
                    {sectionGroups.map((group) => (
                        <div className="super-admin-section-nav-group" key={group.label}>
                            <span className="super-admin-section-nav-label">{group.label}</span>
                            {group.sections.map(([value, label, Icon]) => (
                                <button aria-selected={tab === value} className={tab === value ? "is-active" : ""} key={value} onClick={() => setTab(value)} role="tab" type="button">
                                    <Icon fontSize="small" /><span>{label}</span>
                                    {sectionCounts[value] !== undefined ? <small>{sectionCounts[value]}</small> : null}
                                    {draftDirty && draftSections.includes(value) ? <i aria-label={pl.superAdmin.operatorData.unsaved} className="super-admin-section-dirty" role="img" title={pl.superAdmin.operatorData.unsaved} /> : null}
                                </button>
                            ))}
                        </div>
                    ))}
                </nav>

                <div className="super-admin-section-content">
                    {loading ? <div className="super-admin-directory-loading"><Refresh fontSize="small" />{pl.superAdmin.workspace.loading}</div> : null}
                    {!loading && tab === "users" ? renderUsers() : null}
                    {!loading && tab === "departments" ? renderDepartments() : null}
                    {!loading && tab === "couriers" ? renderCouriers() : null}
                    {!loading && tab === "configuration" ? renderConfiguration() : null}
                    {tab === "data" ? (
                        <OperatorDataPanel
                            draft={draft}
                            error={saveError}
                            onReset={onResetDraft}
                            onSave={onSaveConfiguration}
                            onUpdateDraft={onUpdateDraft}
                            operator={operator}
                            saving={saving}
                        />
                    ) : null}
                    {tab === "settings" ? <OperatorSettingsPanel operatorId={operatorId} /> : null}
                    {tab === "payments" ? <OperatorPaymentsSwitch key={operatorId} operatorId={operatorId} /> : null}
                    {tab === "access" ? (
                        <OperatorAccessPanel onChangeStatus={onChangeStatus} operator={operator} users={users} />
                    ) : null}
                    {tab === "subscription" ? <OperatorSubscriptionPanel key={operatorId} operatorId={operatorId} /> : null}
                    {tab === "devices" ? <OperatorDevicesPanel operatorId={operatorId} users={users} /> : null}
                    {tab === "readModels" ? <OperatorReadModelPanel operatorId={operatorId} /> : null}
                    {tab === "privacy" ? <OperatorPrivacyPanel onErased={onDataErased} operator={operator} /> : null}
                </div>
            </div>
        </article>
    );
}

export default OperatorWorkspace;
