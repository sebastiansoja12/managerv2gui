import React, {useCallback, useEffect, useRef, useState} from "react";
import {Alert, Button, CircularProgress} from "components/ui";
import {Refresh} from "components/ui/icons";
import {getBackendErrorMessage} from "../../api/errorMessage";
import {useAuthState} from "../../auth/AuthState";
import Department from "../../class/depots/Department";
import departmentService from "../../hooks/DepartmentService";
import pl from "../../i18n/translate";
import DepartmentMapWorkspace from "./DepartmentMapWorkspace";
import "./styles/warehouse-map.css";

function WarehouseMap() {
    const translations = pl.departmentMap.warehouse;
    const {user} = useAuthState();
    const departmentCode = user?.departmentCode;
    const [department, setDepartment] = useState<Department | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const latestRequest = useRef(0);

    const load = useCallback(async () => {
        latestRequest.current += 1;
        const request = latestRequest.current;
        setDepartment(null);
        setError(null);
        if (!departmentCode) {
            setLoading(false);
            setError(translations.noDepartment);
            return;
        }
        setLoading(true);
        try {
            const departments = (await departmentService.getAll()).data || [];
            if (request !== latestRequest.current) {
                return;
            }
            const found = departments.find((candidate) => candidate.departmentCode.value === departmentCode);
            setDepartment(found || null);
            setError(found ? null : translations.notFound.replace("{code}", departmentCode));
        } catch (loadError) {
            if (request === latestRequest.current) {
                setError(getBackendErrorMessage(loadError, translations.loadError));
            }
        } finally {
            if (request === latestRequest.current) {
                setLoading(false);
            }
        }
    }, [departmentCode, translations]);

    useEffect(() => {
        load();
        return () => {
            latestRequest.current += 1;
        };
    }, [load]);

    return (
        <main className="warehouse-map-page">
            {loading ? (
                <div className="warehouse-map-loading" role="status">
                    <CircularProgress size={20} /> {pl.departmentMap.page.loading}
                </div>
            ) : null}
            {error ? (
                <>
                    <Alert severity="error">{error}</Alert>
                    <div><Button startIcon={<Refresh />} variant="outlined" onClick={load}>{pl.common.refresh}</Button></div>
                </>
            ) : null}
            {department ? (
                <DepartmentMapWorkspace departmentCode={department.departmentCode.value}
                                        departmentId={String(department.departmentId)}
                                        key={String(department.departmentId)} />
            ) : null}
        </main>
    );
}

export default WarehouseMap;
