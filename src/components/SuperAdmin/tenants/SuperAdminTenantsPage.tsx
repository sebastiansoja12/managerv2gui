import React, {useEffect, useMemo, useState} from "react";
import {Dialog} from "components/ui";
import {Business} from "components/ui/icons";
import TenantService from "../../../hooks/TenantService";
import TenantDirectoryService from "../../../hooks/TenantDirectoryService";
import GeocodingConfigurationService from "../../../hooks/GeocodingConfigurationService";
import pl from "../../../i18n/translate";
import {createEmptyTenantDraft, Feature, hasFeature, Tenant, TenantDraft, tenantToDraft} from "../../Tenants/model/Tenant";
import {CourierDto} from "../../Couriers/dto/CourierDto";
import {GeocodingProviderDefinition} from "../../GlobalConfiguration/model/GeocodingConfiguration";
import Department from "../../../class/depots/Department";
import {User} from "../../Users/model/User";
import SuperAdminLayout from "../layout/SuperAdminLayout";
import {getFeatureLabels} from "./featureLabels";
import ImpersonationDialog from "./ImpersonationDialog";
import TenantDirectoryDialog from "./TenantDirectoryDialog";
import TenantEditor from "./TenantEditor";
import TenantList from "./TenantList";
import TenantMetrics from "./TenantMetrics";
import TenantWorkspace, {TenantWorkspaceTab} from "./TenantWorkspace";
import TenantUserDialog from "./TenantUserDialog";
import {getTenantIdValue, toCreateRequest, toUpdateRequest, withFeature} from "./tenantPanelUtils";

function SuperAdminTenantsPage() {
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [geocodingProviders, setGeocodingProviders] = useState<GeocodingProviderDefinition[]>([]);
    const [selectedTenantId, setSelectedTenantId] = useState<string>("");
    const [draft, setDraft] = useState<TenantDraft>(createEmptyTenantDraft());
    const [workspaceTab, setWorkspaceTab] = useState<TenantWorkspaceTab>("users");
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [createMode, setCreateMode] = useState(false);
    const [directoryUsers, setDirectoryUsers] = useState<User[]>([]);
    const [directoryDepartments, setDirectoryDepartments] = useState<Department[]>([]);
    const [directoryCouriers, setDirectoryCouriers] = useState<CourierDto[]>([]);
    const [directoryLoading, setDirectoryLoading] = useState(false);
    const [userDialogOpen, setUserDialogOpen] = useState(false);
    const [impersonationDialogOpen, setImpersonationDialogOpen] = useState(false);
    const [directoryDialogMode, setDirectoryDialogMode] = useState<"department" | "courier" | null>(null);
    const featureLabels = getFeatureLabels();

    useEffect(() => {
        let active = true;
        Promise.all([
            TenantService.getAll(),
            GeocodingConfigurationService.getProviders(),
        ])
            .then(([tenantResponse, geocodingProviderResponse]) => {
                if (!active || !Array.isArray(tenantResponse.data) || !Array.isArray(geocodingProviderResponse.data)) {
                    return;
                }

                const loadedTenants = tenantResponse.data;
                const loadedGeocodingProviders = geocodingProviderResponse.data;
                setTenants(loadedTenants);
                setGeocodingProviders(loadedGeocodingProviders);
                if (loadedTenants.length) {
                    setSelectedTenantId(getTenantIdValue(loadedTenants[0]));
                    setDraft(tenantToDraft(loadedTenants[0]));
                    setCreateMode(false);
                } else {
                    setSelectedTenantId("");
                    setDraft(createEmptyTenantDraft(loadedGeocodingProviders[0]?.provider));
                    setCreateMode(true);
                }
                setError("");
            })
            .catch(() => {
                if (active) {
                    setError(pl.superAdmin.list.loadError);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    const selectedTenant = tenants.find((tenant) => getTenantIdValue(tenant) === selectedTenantId);

    const loadDirectory = (tenantId: string) => {
        setDirectoryLoading(true);
        Promise.all([
            TenantDirectoryService.getUsers(tenantId),
            TenantDirectoryService.getDepartments(tenantId),
            TenantDirectoryService.getCouriers(tenantId),
        ]).then(([users, departments, couriers]) => {
            setDirectoryUsers(users);
            setDirectoryDepartments(departments);
            setDirectoryCouriers(couriers);
        }).catch(() => {
            setError(pl.superAdmin.workspace.loadError);
            setDirectoryUsers([]);
            setDirectoryDepartments([]);
            setDirectoryCouriers([]);
        }).finally(() => setDirectoryLoading(false));
    };

    useEffect(() => {
        if (!createMode && selectedTenantId) {
            loadDirectory(selectedTenantId);
        }
    }, [createMode, selectedTenantId]);

    const filteredTenants = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        if (!normalizedQuery) {
            return tenants;
        }

        return tenants.filter((tenant) => (
            tenant.companyName.toLowerCase().includes(normalizedQuery)
            || getTenantIdValue(tenant).includes(normalizedQuery)
            || String(tenant.taxId?.value ?? "").toLowerCase().includes(normalizedQuery)
        ));
    }, [tenants, query]);

    const activeTenants = tenants.filter((tenant) => tenant.status === "ACTIVE").length;
    const lockerTenants = tenants.filter((tenant) => tenant.supportsLockers).length;
    const internationalTenants = tenants.filter((tenant) => tenant.supportsInternationalShipping).length;
    const enabledFeatures = featureLabels.reduce((total, feature) => (
        total + tenants.filter((tenant) => hasFeature(tenant.configuration, feature.key)).length
    ), 0);

    const selectTenant = (tenant: Tenant) => {
        setCreateMode(false);
        setSelectedTenantId(getTenantIdValue(tenant));
        setDraft(tenantToDraft(tenant));
        setError("");
    };

    const openTenant = (tenantId: string, section: TenantWorkspaceTab = "users") => {
        const tenant = tenants.find((currentTenant) => getTenantIdValue(currentTenant) === tenantId);
        if (tenant && tenantId !== selectedTenantId) {
            selectTenant(tenant);
        }
        setWorkspaceTab(section);
    };

    const startCreate = () => {
        setCreateMode(true);
        setDraft(createEmptyTenantDraft(geocodingProviders[0]?.provider));
        setError("");
        setUserDialogOpen(false);
        setDirectoryDialogMode(null);
    };

    const closeCreate = () => {
        setCreateMode(false);
        setError("");
        if (selectedTenant) {
            setDraft(tenantToDraft(selectedTenant));
        }
    };

    const updateDraft = <K extends keyof TenantDraft>(key: K, value: TenantDraft[K]) => {
        setDraft((currentDraft) => ({
            ...currentDraft,
            [key]: value,
        }));
    };

    const toggleFeature = (key: Feature) => {
        setDraft((currentDraft) => withFeature(currentDraft, key, !hasFeature(currentDraft.configuration, key)));
    };

    const replaceTenant = (savedTenant: Tenant) => {
        const tenantId = getTenantIdValue(savedTenant);
        setTenants((currentTenants) => currentTenants.map((currentTenant) => (
            getTenantIdValue(currentTenant) === tenantId ? savedTenant : currentTenant
        )));
        if (tenantId === selectedTenantId) {
            setDraft((currentDraft) => ({
                ...tenantToDraft(savedTenant),
                ...toUpdateRequest(currentDraft),
                configuration: savedTenant.configuration || currentDraft.configuration,
                status: savedTenant.status,
            }));
        }
    };

    const resetDraft = () => {
        if (selectedTenant) {
            setDraft(tenantToDraft(selectedTenant));
        }
        setError("");
    };

    const changeTenantStatus = async (status: "ACTIVE" | "INACTIVE") => {
        if (!selectedTenant) {
            return;
        }
        const tenantId = getTenantIdValue(selectedTenant);
        const response = await TenantService.update(tenantId, toUpdateRequest({
            ...tenantToDraft(selectedTenant),
            status,
        }));
        const savedTenant = response.data;
        setTenants((currentTenants) => currentTenants.map((currentTenant) => (
            getTenantIdValue(currentTenant) === tenantId ? savedTenant : currentTenant
        )));
        setDraft((currentDraft) => ({...currentDraft, status: savedTenant.status}));
    };

    const toggleStatus = () => {
        updateDraft("status", draft.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
    };

    const refreshDirectory = () => {
        if (selectedTenantId) {
            loadDirectory(selectedTenantId);
        }
    };

    const saveDraft = () => {
        setSaving(true);

        const saveOperation = createMode || !draft.tenantId
            ? TenantService.create(toCreateRequest(draft))
                .then((response) => TenantService.getById(response.data.value))
            : TenantService.update(draft.tenantId, toUpdateRequest(draft));

        saveOperation
            .then((response) => {
                const savedTenant = response.data;
                setTenants((currentTenants) => {
                    const tenantId = getTenantIdValue(savedTenant);
                    const exists = currentTenants.some((currentTenant) => getTenantIdValue(currentTenant) === tenantId);
                    return exists
                        ? currentTenants.map((currentTenant) => getTenantIdValue(currentTenant) === tenantId ? savedTenant : currentTenant)
                        : currentTenants.concat(savedTenant);
                });
                setCreateMode(false);
                setSelectedTenantId(getTenantIdValue(savedTenant));
                setDraft(tenantToDraft(savedTenant));
                setError("");
            })
            .catch(() => {
                setError(pl.superAdmin.list.saveError);
            })
            .finally(() => setSaving(false));
    };

    return (
        <SuperAdminLayout error={error} onCreate={startCreate} onOpenTenant={openTenant} onTenantSaved={replaceTenant} tenants={tenants}>
            <TenantMetrics
                activeTenants={activeTenants}
                enabledFeatures={enabledFeatures}
                internationalTenants={internationalTenants}
                lockerTenants={lockerTenants}
            />

            <section className="super-admin-grid">
                <TenantList
                    error={error}
                    filteredTenants={filteredTenants}
                    loading={loading}
                    onCreate={startCreate}
                    onQueryChange={setQuery}
                    onSelect={selectTenant}
                    query={query}
                    selectedTenantId={selectedTenantId}
                />
                {selectedTenant ? (
                    <TenantWorkspace
                        featureLabels={featureLabels}
                        initialTab={workspaceTab}
                        couriers={directoryCouriers}
                        departments={directoryDepartments}
                        draft={draft}
                        loading={directoryLoading}
                        onAddCourier={() => setDirectoryDialogMode("courier")}
                        onAddDepartment={() => setDirectoryDialogMode("department")}
                        onAddUser={() => setUserDialogOpen(true)}
                        onChangeStatus={changeTenantStatus}
                        onDataErased={refreshDirectory}
                        onImpersonate={() => setImpersonationDialogOpen(true)}
                        onRefresh={refreshDirectory}
                        onResetDraft={resetDraft}
                        onSaveConfiguration={saveDraft}
                        onToggleFeature={toggleFeature}
                        onUpdateDraft={updateDraft}
                        saveError={error}
                        tenant={selectedTenant}
                        saving={saving}
                        users={directoryUsers}
                    />
                ) : (
                    <article className="super-admin-panel super-admin-tenant-workspace">
                        <div className="super-admin-empty-state super-admin-tenant-empty-state">
                            <Business fontSize="large"/>
                            <strong>{pl.superAdmin.list.emptyTitle}</strong>
                            <span>{pl.superAdmin.list.emptyDescription}</span>
                        </div>
                    </article>
                )}
            </section>

            <Dialog
                className="super-admin-dialog super-admin-tenant-create-dialog"
                fullWidth
                maxWidth="lg"
                onClose={saving ? undefined : closeCreate}
                open={createMode}
            >
                <TenantEditor
                    createMode
                    draft={draft}
                    error={error}
                    geocodingProviders={geocodingProviders}
                    onCreate={closeCreate}
                    onSave={saveDraft}
                    onToggleFeature={toggleFeature}
                    onToggleStatus={toggleStatus}
                    onUpdateDraft={updateDraft}
                    saving={saving}
                />
            </Dialog>

            {!createMode && selectedTenant ? (
                <>
                    <TenantUserDialog departments={directoryDepartments} onClose={() => setUserDialogOpen(false)} onCreated={refreshDirectory} open={userDialogOpen} tenantId={selectedTenantId} tenantName={selectedTenant.companyName} />
                    <ImpersonationDialog onClose={() => setImpersonationDialogOpen(false)} open={impersonationDialogOpen} tenantId={selectedTenantId} tenantName={selectedTenant.companyName} />
                    <TenantDirectoryDialog departments={directoryDepartments} mode={directoryDialogMode} onClose={() => setDirectoryDialogMode(null)} onCreated={refreshDirectory} tenantId={selectedTenantId} tenantName={selectedTenant.companyName} />
                </>
            ) : null}
        </SuperAdminLayout>
    );
}

export default SuperAdminTenantsPage;
