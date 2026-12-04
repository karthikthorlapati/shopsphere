const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateCouponDiscount } = require("./coupon");

test("applies WELCOME10 case-insensitively above the minimum subtotal", () => {
  assert.deepEqual(calculateCouponDiscount(750, "welcome10"), {
    code: "WELCOME10",
    discount: 75
  });
});

test("caps the WELCOME10 discount at ₹500", () => {
  assert.deepEqual(calculateCouponDiscount(10000, "WELCOME10"), {
    code: "WELCOME10",
    discount: 500
  });
});

test("rejects unknown coupons and subtotals below the minimum", () => {
  assert.throws(() => calculateCouponDiscount(750, "INVALID"), /Invalid coupon code/);
  assert.throws(() => calculateCouponDiscount(499, "WELCOME10"), /minimum subtotal/);
});

test("does not discount an order with no coupon", () => {
  assert.deepEqual(calculateCouponDiscount(200, undefined), {
    code: null,
    discount: 0
  });
});
