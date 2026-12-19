import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import trip from "../src/trip.json" with { type: "json" };
test("ten consecutive days with local images and timed activities", () => {
  assert.deepEqual(
    trip.map((d) => d.date),
    Array.from({ length: 10 }, (_, i) => "2027-02-" + (18 + i)),
  );
  for (const day of trip) {
    assert(existsSync("public/" + day.image));
    assert(day.titleEn && day.activities.length);
    for (const a of day.activities) {
      assert(a.name && a.time && a.nameEn);
      if (a.url) assert.equal(new URL(a.url).protocol, "https:");
    }
  }
});
test("lodging has no address and public activities only use allowed fields", () => {
  for (const a of trip.flatMap((d) => d.activities)) {
    if (a.name.includes("住宿")) assert(!a.address);
    assert(
      Object.keys(a).every((k) =>
        [
          "time",
          "name",
          "nameEn",
          "checkIn",
          "choice",
          "note",
          "flight",
          "address",
          "url",
        ].includes(k),
      ),
    );
  }
});
test("four stays, alternative activities, train and flight boundaries", () => {
  assert.deepEqual(
    trip.map((d) => d.night?.split(" · ")[1]),
    [
      "Anchorage",
      "Girdwood",
      "Girdwood",
      "Downtown Anchorage",
      "Downtown Anchorage",
      ...Array(4).fill("Fairbanks"),
      undefined,
    ],
  );
  assert.deepEqual(
    trip.flatMap((d) =>
      d.activities
        .filter((a) => a.flight)
        .map((a) => [d.date, a.flight, a.time]),
    ),
    [
      ["2027-02-18", "arrival", "13:21"],
      ["2027-02-27", "departure", "07:00"],
    ],
  );
  assert.equal(
    new Set(trip[3].activities.map((a) => a.choice).filter(Boolean)).size,
    2,
  );
  assert.deepEqual(
    trip[5].activities.map((a) => a.time),
    ["06:30", "07:30", "08:30", "约 20:00"],
  );
});
