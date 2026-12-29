import {useEffect, useState} from "react";
import Department from "../../class/depots/Department";
import DepartmentService from "../../hooks/DepartmentService";

export const useDepartments = () => {
    const [departments, setDepartments] = useState<Department[]>([]);

    useEffect(() => {
        let active = true;
        DepartmentService.getAll()
            .then((response) => active && setDepartments(Array.isArray(response.data) ? response.data : []))
            .catch(() => active && setDepartments([]));
        return () => {active = false;};
    }, []);

    return departments;
};
