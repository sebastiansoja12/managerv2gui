import {parseOptionalId} from "./identifier";

describe("parseOptionalId", () => {
    it("keeps large ids as exact strings", () => {
        expect(parseOptionalId(" 6047483447382963523 ")).toBe("6047483447382963523");
        expect(parseOptionalId("9223372036854775807")).toBe("9223372036854775807");
        expect(parseOptionalId("94151")).toBe("94151");
    });

    it("treats empty input as no id and rejects invalid values", () => {
        expect(parseOptionalId("  ")).toBeNull();
        expect(parseOptionalId("0")).toBeUndefined();
        expect(parseOptionalId("-5")).toBeUndefined();
        expect(parseOptionalId("12.5")).toBeUndefined();
        expect(parseOptionalId("abc")).toBeUndefined();
        expect(parseOptionalId("9223372036854775808")).toBeUndefined();
        expect(parseOptionalId("10000000000000000000")).toBeUndefined();
    });
});
