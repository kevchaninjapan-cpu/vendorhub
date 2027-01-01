import { describe,it,expect } from "vitest";
import { normalisePlan,estimatePlan } from "./marketing-plan";
describe("marketing planning",()=>{
 it("defaults to no extras",()=>expect(normalisePlan(null)).toEqual({services:[],budget:0}));
 it("deduplicates requests",()=>expect(normalisePlan({services:["social","social"],budget:100}).services).toEqual(["social"]));
 it("excludes unavailable hosting",()=>expect(normalisePlan({services:["hosting"],budget:0}).services).toEqual([]));
 it.each([-1,0.5,100001,NaN])("rejects invalid budget %s",budget=>expect(()=>normalisePlan({budget})).toThrow());
 it("keeps first payment separate",()=>expect(estimatePlan(1490,129,{budget:300,services:["photos"]})).toEqual({firstPayment:1619,plannedSubtotal:1919,quoteRequired:true}));
});

