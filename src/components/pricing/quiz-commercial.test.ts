import { describe, expect, it } from "vitest";
import { recommend } from "./quiz";
import { PACKS } from "./packs";
const basic = { budget: "starter", who: "me", time: "lots", offers: "comfortable", reach: "basics" };
describe("commercial quiz", () => {
 it("recommends Starter for independent sellers", () => expect(recommend(basic)?.pack).toBe("starter"));
 it("does not hide a budget conflict", () => { const r = recommend({...basic, who: "them"}); expect(r?.pack).toBe("elite"); expect(r?.budgetConflict).toBe(true); });
 it("selects Pro for advanced marketing", () => expect(recommend({...basic, budget: "pro", reach: "wider"})?.pack).toBe("pro"));
 it("rejects incomplete responses", () => expect(recommend({})).toBeNull());
 it("preserves approved prices", () => expect(PACKS.map(p=>[p.upfront,p.monthly])).toEqual([[499,49],[1490,129],[3490,199]]));
});

