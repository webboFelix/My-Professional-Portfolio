import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adjacentItem,
  boundaryDirection,
  fuzzyScore,
} from "./cheatsheetSearch.mjs";

test("fuzzy search ranks exact and approximate matches without matching unrelated text", () => {
  assert.ok(fuzzyScore("iptables", "Linux firewall with iptables and nftables") >= 80);
  assert.ok(fuzzyScore("host inventry", "Host inventory and baseline") > 0);
  assert.equal(fuzzyScore("kubernetes", "Windows event auditing"), 0);
  assert.equal(fuzzyScore("", "anything"), 0);
});

test("scroll progression requires a scrollable panel and movement at its boundary", () => {
  assert.equal(
    boundaryDirection({
      scrollTop: 600,
      clientHeight: 400,
      scrollHeight: 1000,
      deltaY: 40,
    }),
    "next",
  );
  assert.equal(
    boundaryDirection({
      scrollTop: 0,
      clientHeight: 400,
      scrollHeight: 1000,
      deltaY: -30,
    }),
    "previous",
  );
  assert.equal(
    boundaryDirection({
      scrollTop: 0,
      clientHeight: 400,
      scrollHeight: 400,
      deltaY: 50,
    }),
    null,
  );
  assert.equal(
    boundaryDirection({
      scrollTop: 100,
      clientHeight: 400,
      scrollHeight: 1000,
      deltaY: 50,
    }),
    null,
  );
});

test("adjacent subsection navigation does not wrap at either end", () => {
  const items = [{ id: "one" }, { id: "two" }];
  assert.equal(adjacentItem(items, "one", "previous"), null);
  assert.equal(adjacentItem(items, "two", "next"), null);
  assert.equal(adjacentItem(items, "one", "next").id, "two");
});
