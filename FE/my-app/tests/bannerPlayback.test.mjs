import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { useBannerPlayback } from "../src/hooks/client/useBannerPlayback.js";

test("banner chuyển vòng mỗi 6 giây và hủy lịch khi dừng hoặc rời trang", async (t) => {
  const dom = new JSDOM("<main></main>", { pretendToBeVisual: true });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  t.mock.timers.enable({ apis: ["setTimeout"] });
  window.setTimeout = globalThis.setTimeout;
  window.clearTimeout = globalThis.clearTimeout;
  const motion = new window.EventTarget();
  motion.matches = false;
  window.matchMedia = () => motion;
  const root = createRoot(document.querySelector("main"));
  let playback;
  function Harness({ count }) {
    playback = useBannerPlayback(count);
    return null;
  }
  const render = (count) => act(() => root.render(React.createElement(Harness, { count })));
  const tick = (ms) => act(() => t.mock.timers.tick(ms));

  await render(2);
  await tick(5999);
  assert.equal(playback.index, 0);
  await tick(1);
  assert.equal(playback.index, 1);
  await tick(6000);
  assert.equal(playback.index, 0);

  for (const setter of [playback.setIsHovered, playback.setHasFocus, playback.setIsPaused]) {
    await act(() => setter(true));
    await tick(6000);
    assert.equal(playback.index, 0);
    await act(() => setter(false));
  }

  await act(() => playback.move(-1));
  assert.equal(playback.index, 1);
  await render(1);
  assert.equal(playback.index, 0);
  assert.equal(playback.isPlaying, false);
  await render(3);
  await act(() => playback.setIsHovered(true));
  motion.matches = true;
  await act(() => motion.dispatchEvent(new window.Event("change")));
  await act(() => playback.setIsHovered(false));
  assert.equal(playback.isPaused, true);
  assert.equal(playback.isPlaying, false);
  await act(() => playback.setIsPaused(false));
  await act(() => root.unmount());
  dom.window.close();
});
