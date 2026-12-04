const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateCartTotals } = require("./cartController");

test("calculates item subtotals and cart subtotal", () => {
  const result = calculateCartTotals({
    items: [
      { product: { price: 250 }, quantity: 2 },
      { product: { price: 100 }, quantity: 3 }
    ]
  });

  assert.equal(result.items[0].itemSubtotal, 500);
  assert.equal(result.items[1].itemSubtotal, 300);
  assert.equal(result.subtotal, 800);
});

test("ignores deleted product references safely", () => {
  const result = calculateCartTotals({
    items: [
      { product: null, quantity: 4 },
      { product: { price: 75 }, quantity: 2 }
    ]
  });

  assert.equal(result.items.length, 1);
  assert.equal(result.subtotal, 150);
});
