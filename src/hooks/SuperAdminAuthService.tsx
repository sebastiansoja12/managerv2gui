import http from "../http-super-admin";
import {LoginRequest} from "../components/LoginPage/model/LoginRequest";
import {PlatformOwnerProfile} from "../components/SuperAdmin/auth/model/PlatformOwnerProfile";

const login = (loginRequest: LoginRequest) => {
    return http.post<void>("/platform/auth/login", loginRequest);
};

const me = () => {
    return http.get<PlatformOwnerProfile>("/platform/auth/me");
};

const logout = () => {
    return http.post<void>("/platform/auth/logout");
};

const startImpersonation = (tenantId: string | number) => {
    return http.post<{userId: number; username: string; tenantId: number}>("/platform/auth/impersonations", {tenantId});
};

const SuperAdminAuthService = {
    login,
    me,
    logout,
    startImpersonation,
};

export default SuperAdminAuthService;
