import assert from "node:assert/strict";
import test from "node:test";
import { getBannerContent } from "../src/components/client/home/bannerContent.js";
import { INITIAL_MOCK_BANNERS } from "../src/constants/bannerPresets.js";

test("Home renders the existing banner titles without inline image tokens and keeps their links", () => {
  for (const slide of INITIAL_MOCK_BANNERS) {
    const content = getBannerContent(slide, slide.position === "hero_slide");
    assert.doesNotMatch(content.title, /\{img\d\}|\s{2}/);
    assert.equal(content.link, slide.primary_cta_link);
    assert.equal(content.label, slide.primary_cta_label);
  }
});

test("Home supports legacy headlines and external campaign links", () => {
  const slide = {
    titlePrefix: "MacBook",
    titleSuffix: "Pro",
    primaryCta: { label: "Chi tiết", link: "https://example.com/mac" },
  };
  assert.deepEqual(getBannerContent(slide, true), {
    title: "MacBook Pro",
    label: "Chi tiết",
    link: "https://example.com/mac",
  });
});

test("Home keeps section anchors and relative store links", () => {
  for (const target of ["#new-arrivals", "?sale=true", "products?cate=audio", "./products"]) {
    const slide = { primary_cta_link: target, primary_cta_label: "Xem ngay" };
    const content = getBannerContent(slide, true);
    assert.equal(content.link, target);
    assert.equal(content.label, "Xem ngay");
  }
});

test("Missing and unsafe CTA targets fall back to the corresponding store page", () => {
  for (const target of [null, "", "javascript:alert(1)", "//example.com", "/\\example.com", "https://"]) {
    const slide = { primary_cta_link: target };
    assert.equal(getBannerContent(slide, true).link, "/products");
    assert.equal(getBannerContent(slide, false).link, "/products?sale=true");
  }
});
