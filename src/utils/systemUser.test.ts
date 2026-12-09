import pl from "../i18n/translate";
import {isSystemUser} from "./systemUser";

describe("systemUser", () => {
    it.each([0, "0", " 0 "])("treats user id %p as the system", (userId) => {
        expect(isSystemUser(userId)).toBe(true);
    });

    it.each([null, undefined, "", 7, "12"])("does not treat user id %p as the system", (userId) => {
        expect(isSystemUser(userId)).toBe(false);
    });

    it("has a system label", () => {
        expect(pl.common.systemUser).toBe("System");
    });
});
