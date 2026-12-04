const test = require("node:test");
const assert = require("node:assert/strict");
const { canTransitionOrderStatus } = require("./orderStatus");

test("allows normal forward order transitions", () => {
  assert.equal(canTransitionOrderStatus("pending", "confirmed"), true);
  assert.equal(canTransitionOrderStatus("shipped", "delivered"), true);
});

test("rejects backwards and terminal transitions", () => {
  assert.equal(canTransitionOrderStatus("delivered", "pending"), false);
  assert.equal(canTransitionOrderStatus("cancelled", "confirmed"), false);
});
