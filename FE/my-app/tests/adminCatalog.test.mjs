import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";

const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const root = createRoot(document.getElementById("root"));
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
const { useAdminAttributes } = await vite.ssrLoadModule("/src/hooks/admin/useAdminAttributes.js");
const { useAddProduct } = await vite.ssrLoadModule("/src/hooks/admin/useAddProduct.js");
const { useAdminProducts } = await vite.ssrLoadModule("/src/hooks/admin/useAdminProducts.js");
const { API_BASE_URL } = await vite.ssrLoadModule("/src/constants/api.js");
const { default: AttributeTableRow } = await vite.ssrLoadModule("/src/components/admin/attribute/AttributeTableRow.jsx");
const { default: ProductTableRow } = await vite.ssrLoadModule("/src/components/admin/products/management/ProductTableRow.jsx");

after(async () => {
  await act(async () => root.unmount());
  await vite.close();
  dom.window.close();
});

test("tạo thuộc tính gửi mã, nhãn riêng và hiển thị options sau khi tải lại", async (t) => {
  const attribute = {
    id: 1, name: "color", display_name: "Màu sắc", status: 1,
    options: [{ id: 2, value: "Đỏ" }, { id: 3, value: "Xanh" }],
  };
  let created = false;
  const fetch = t.mock.method(globalThis, "fetch", async (_url, options) => {
    if (options.method === "POST") {
      created = true;
      return Response.json({ data: { id: 1 } }, { status: 201 });
    }
    return Response.json({ data: created ? [attribute] : [] });
  });
  let state;
  function Harness() {
    state = useAdminAttributes();
    return React.createElement("table", null,
      React.createElement("tbody", null, state.attributes.map((row) =>
        React.createElement(AttributeTableRow, { key: row.id, attribute: row }))));
  }
  await act(async () => root.render(React.createElement(Harness)));
  await act(async () => state.handleSubmit({ preventDefault() {} }));
  assert.equal(fetch.mock.callCount(), 1);
  assert.match(state.error, /mã, nhãn/);
  await act(async () => {
    for (const [name, value] of Object.entries({ name: " color ", displayName: " Màu sắc ", values: "Đỏ, , Xanh" })) {
      state.handleInputChange({ target: { name, value } });
    }
  });
  await act(async () => state.handleSubmit({ preventDefault() {} }));
  const sent = fetch.mock.calls.find(({ arguments: [, options] }) => options.method === "POST");
  assert.deepEqual(JSON.parse(sent.arguments[1].body), { name: "color", display_name: "Màu sắc", options: ["Đỏ", "Xanh"] });
  assert.equal(fetch.mock.callCount(), 3);
  assert.match(document.querySelector("tbody").textContent, /Màu sắc.*color.*Đỏ.*Xanh/);
  await act(async () => root.render(null));
});

test("danh sách sản phẩm phân giải URL ảnh tương đối và tuyệt đối một lần", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({
    data: [
      { id: 1, name: "Relative", images: [{ img_url: "uploads/products/one.png" }] },
      { id: 2, name: "Absolute", images: [{ img_url: "https://example.test/two.png" }] },
    ],
  }));
  function Harness() {
    const { products } = useAdminProducts();
    return React.createElement("table", null,
      React.createElement("tbody", null, products.map((product) =>
        React.createElement(ProductTableRow, { key: product.id, product }))));
  }
  await act(async () => root.render(React.createElement(MemoryRouter, null, React.createElement(Harness))));
  assert.deepEqual([...document.querySelectorAll("tbody img")].map((image) => image.getAttribute("src")), [
    `${API_BASE_URL}/uploads/products/one.png`,
    "https://example.test/two.png",
  ]);
  await act(async () => root.render(null));
});

test("chặn đợt chọn ảnh quá dung lượng hoặc quá 10 ảnh và giữ ảnh hợp lệ đã chọn", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ data: [] }));
  let state;
  function Harness() {
    state = useAddProduct();
    return null;
  }
  await act(async () => root.render(React.createElement(MemoryRouter, null, React.createElement(Harness))));
  const valid = new File(["image"], "valid.png", { type: "image/png" });
  const limit = new File([new Uint8Array(5 * 1024 * 1024)], "limit.png", { type: "image/png" });
  const select = async (files) => {
    const target = { files, value: "selected" };
    await act(async () => state.handleImageChange({ target }));
    assert.equal(target.value, "");
  };
  await select([valid, limit]);
  assert.equal(state.images.length, 0);
  assert.match(state.notification.message, /5 MiB/);
  await select(Array(10).fill(valid));
  assert.equal(state.images.length, 10);
  await select([valid]);
  assert.equal(state.images.length, 10);
  assert.match(state.notification.message, /10 ảnh/);
  for (const { url } of state.images) URL.revokeObjectURL(url);
  await act(async () => root.render(null));
});
