import { describe, expect, it } from "vitest";
import { COLLEAGUES, TERRITORY_ORDER } from "../lib/colleagues";
import { placeColleagues, SLOTS } from "../lib/colleague-panorama";

describe("colleague panorama", () => {
  it("gives every colleague a burrow of its own, in path order", () => {
    const pins = placeColleagues();
    expect(pins).toHaveLength(COLLEAGUES.length);
    expect(new Set(pins.map((pin) => `${pin.x},${pin.y}`)).size).toBe(pins.length);
    for (const pin of pins) {
      expect(SLOTS[pin.territory]).toContainEqual([pin.x, pin.y]);
      expect(pin.territory).toBe(pin.colleague.territory);
    }
    const order = pins.map((pin) => TERRITORY_ORDER.indexOf(pin.territory));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("says which territory is full instead of stacking burrows", () => {
    const crowd = Array.from({ length: SLOTS.Bac.length + 1 }, (_, i) => ({
      ...COLLEAGUES[0],
      name: `Collègue ${i}`,
      site: `https://exemple-${i}.fr/`,
      territory: "Bac" as const,
    }));
    expect(() => placeColleagues(crowd)).toThrow(/Bac/);
  });
});
