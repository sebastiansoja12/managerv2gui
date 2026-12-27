import pl from "../../i18n/translate";

export const processTypeLabel = (processType?: string | null): string => {
    if (!processType) {
        return pl.shipments.routeHistory.defaultOperation;
    }

    return (pl.routeLogs.processTypes as Record<string, string>)[processType] || processType;
};
