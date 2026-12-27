import {translations} from "../../i18n";
import {setLanguage} from "../../i18n/languageStore";
import ProcessTypeDto from "./dto/enum/ProcessTypeDto";
import {processTypeLabel} from "./processTypeLabel";

describe("processTypeLabel", () => {
    beforeEach(() => {
        setLanguage("pl");
    });

    it("translates the process type", () => {
        expect(processTypeLabel("ROUTE")).toBe("W trasie");
        expect(processTypeLabel("MISS")).toBe("Niedoręczona");
        expect(processTypeLabel("CANCELED")).toBe("Anulowana");
    });

    it("falls back to the default operation without a process type", () => {
        expect(processTypeLabel(undefined)).toBe("Operacja");
        expect(processTypeLabel(null)).toBe("Operacja");
    });

    it("keeps an unknown process type readable", () => {
        expect(processTypeLabel("NEW_TYPE")).toBe("NEW_TYPE");
    });

    it.each(Object.entries(translations))("has a label for every process type in %s", (_, translation) => {
        expect(Object.keys(translation.routeLogs.processTypes).sort()).toEqual(Object.values(ProcessTypeDto).sort());
    });
});
