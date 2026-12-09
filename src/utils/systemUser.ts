const SYSTEM_USER_ID = "0";

export const isSystemUser = (userId?: string | number | null) =>
    userId !== null && userId !== undefined && String(userId).trim() === SYSTEM_USER_ID;
