import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTotals, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from "./pricing.js";

test("computeTotals: dưới ngưỡng thì cộng phí giao hàng", () => {
    assert.deepEqual(computeTotals(400000), { subtotal: 400000, shippingFee: SHIPPING_FEE, amount: 400000 + SHIPPING_FEE });
});

test("computeTotals: bằng hoặc trên ngưỡng thì miễn phí giao hàng", () => {
    assert.deepEqual(computeTotals(FREE_SHIPPING_THRESHOLD), {
        subtotal: FREE_SHIPPING_THRESHOLD,
        shippingFee: 0,
        amount: FREE_SHIPPING_THRESHOLD,
    });
    assert.equal(computeTotals(FREE_SHIPPING_THRESHOLD + 1).shippingFee, 0);
});

test("computeTotals: từ chối số tiền không hợp lệ", () => {
    assert.throws(() => computeTotals(-1), RangeError);
    assert.throws(() => computeTotals(1.5), RangeError);
    assert.throws(() => computeTotals("100"), RangeError);
});
