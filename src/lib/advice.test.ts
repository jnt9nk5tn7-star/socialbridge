import { describe, expect, it } from "vitest";
import { computeAdvice, type AdviceSample } from "./advice";

function post(hour: number, saves: number, reach = 1000, extra: Partial<AdviceSample> = {}): AdviceSample {
  return { format: "reel", weekday: 5, hour, impressions: null, reach, views: null, saves, clicks: null, engagement: saves, ...extra };
}

describe("recommended time", () => {
  it("picks the hour with the best median and explains it", () => {
    const samples = [post(17, 26), post(17, 30), post(18, 34), post(18, 36), post(19, 42), post(19, 44), post(19, 40), post(21, 50)];
    const advice = computeAdvice({ network: "instagram", format: "reel", weekday: 5, samples })!;
    expect(advice.time).toBe("19:00");
    expect(advice.metric).toBe("uložení");
    // 21:00 has a single post, so it is not compared.
    expect(advice.hours.map((h) => h.hour)).toEqual(["17:00", "18:00", "19:00"]);
    expect(advice.hours.find((h) => h.hour === "19:00")).toEqual({ hour: "19:00", value: 4.2, count: 3 });
    expect(advice.compared).toContain("v pátek");
    expect(advice.period).toBe("Pátky  ·  180 dní");
    expect(advice.posts).toBe(8);
    expect(Math.round(advice.hours[2].value * advice.scale.compact)).toBe(72);
  });

  it("widens to any day when the weekday has too few posts", () => {
    const samples = [post(9, 10), post(9, 12), post(10, 20), post(10, 22), post(11, 5, 1000, { weekday: 2 }), post(11, 6, 1000, { weekday: 2 })];
    const advice = computeAdvice({ network: "instagram", format: "reel", weekday: 5, samples })!;
    expect(advice.time).toBe("10:00");
    expect(advice.period).toBe("Všechny dny  ·  180 dní");
  });

  it("returns nothing with too little data or a single hour", () => {
    expect(computeAdvice({ network: "instagram", format: "reel", weekday: 5, samples: [post(9, 1), post(10, 2)] })).toBeNull();
    const oneHour = Array.from({ length: 8 }, () => post(9, 3));
    expect(computeAdvice({ network: "instagram", format: "reel", weekday: 5, samples: oneHour })).toBeNull();
  });

  it("compares LinkedIn on clicks per impressions", () => {
    const li = (hour: number, clicks: number) => post(hour, 0, 0, { format: "photo", clicks, impressions: 1000 });
    const samples = [li(8, 25), li(8, 25), li(9, 31), li(9, 31), li(10, 21), li(10, 21)];
    const advice = computeAdvice({ network: "linkedin", format: "photo", weekday: 5, samples })!;
    expect(advice.time).toBe("09:00");
    expect(advice.metric).toBe("prokliku");
  });
});
