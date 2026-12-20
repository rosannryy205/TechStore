import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { createServer } from "vite";

test("thẻ và xem nhanh dùng giá thấp nhất hợp lệ của phiên bản đang bán", async (t) => {
  const dom = new JSDOM("<main></main>");
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.querySelector("main"));
  const vite = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    server: { middlewareMode: true, ws: false },
    appType: "custom",
  });
  t.after(async () => {
    await act(() => root.unmount());
    await vite.close();
    dom.window.close();
  });
  const { useHomeProducts } = await vite.ssrLoadModule("/src/hooks/client/useHomeProducts.js");
  const variants = [
    { id: 1, status: 0, price: 12000000 },
    { id: 2, status: 1, price: 0 },
    { id: 3, status: 1, price: "30000000", sale_price: "28000000" },
  ];
  t.mock.method(globalThis, "fetch", async () => Response.json({
    data: [{ id: 55, variants }, { id: 56, variants: [] }],
  }));

  let result;
  function Harness() {
    result = useHomeProducts();
    return null;
  }
  await act(() => root.render(React.createElement(Harness)));
  for (const [product, unpriced] of [result.newArrivals, result.popular]) {
    assert.deepEqual(product.variants.map((variant) => variant.id), [2, 3]);
    assert.equal(product.minPrice, 28000000);
    assert.equal(product.originalPrice, 30000000);
    assert.equal(product.hasSale, true);
    assert.equal(unpriced.minPrice, null);
  }
});
