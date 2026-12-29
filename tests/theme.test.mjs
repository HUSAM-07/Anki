import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { themeScript } from "../lib/theme.mjs";
import { authenticate } from "../worker/auth.ts";

function start({ saved, blocked = false } = {}) {
  const dataset = {};
  const events = {};
  const picker = { matches: (selector) => selector === "select[data-appearance-picker]" };
  const addEventListener = (name, callback) => (events[name] = callback);
  const system = {
    matches: true,
    addEventListener: (_, callback) => (events.device = callback),
  };
  const localStorage = {
    getItem: () => {
      if (blocked) throw Error("Unavailable");
      return saved;
    },
    setItem: (_, value) => {
      if (blocked) throw Error("Unavailable");
      saved = value;
    },
  };
  runInNewContext(themeScript, {
    document: { documentElement: { dataset }, querySelector: () => picker, addEventListener },
    localStorage,
    matchMedia: () => system,
    addEventListener,
  });
  return {
    dataset,
    picker,
    events,
    system,
    saved: () => saved,
    choose(value) {
      picker.value = value;
      events.change({ target: picker });
    },
  };
}

test("Appearance follows the device until overridden, survives reload and follows other tabs", () => {
  const first = start();
  assert.equal(first.picker.value, "system");
  assert.equal(first.dataset.theme, "dark");
  first.system.matches = false;
  first.events.device();
  assert.equal(first.dataset.theme, "light");
  first.choose("dark");
  first.events.device();
  assert.equal(first.dataset.theme, "dark");
  const next = start({ saved: first.saved() });
  assert.equal(next.picker.value, "dark");
  next.events.storage({ key: "anki-appearance", newValue: "light" });
  assert.equal(next.dataset.theme, "light");
  assert.equal(next.picker.value, "light");
  next.events.storage({ key: null, newValue: null });
  assert.equal(next.picker.value, "system");
  assert.equal(next.dataset.theme, "dark");
});

test("Manual theme changes still work with blocked storage", () => {
  const page = start({ blocked: true });
  assert.equal(page.dataset.theme, "dark");
  page.choose("light");
  assert.equal(page.dataset.theme, "light");
});

test("Both sign-in screens permit the exact shared theme script", async () => {
  const digest = createHash("sha256").update(themeScript).digest("base64");
  for (const path of ["/", "/password"]) {
    const page = await authenticate(new Request("https://example.test" + path), {});
    const html = await page.text();
    assert.ok(html.includes("<script>" + themeScript + "</script>"));
    assert.match(html, /data-appearance-picker/);
    assert.ok(page.headers.get("content-security-policy").includes("script-src 'sha256-" + digest + "';"));
  }
});

test("Appearance menu and sign-in selector persist the same preference", () => {
  const page = start();
  page.events["anki:appearance"]({ detail: "light" });
  assert.equal(page.saved(), "light");
  assert.equal(page.dataset.theme, "light");
  assert.equal(start({ saved: page.saved() }).picker.value, "light");
  page.events["anki:appearance"]({ detail: "system" });
  assert.equal(page.dataset.theme, "dark");
});
