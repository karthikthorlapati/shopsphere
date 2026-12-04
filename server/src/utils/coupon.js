const calculateCouponDiscount = (subtotal, couponInput) => {
  if (couponInput === undefined || couponInput === null || couponInput === "") {
    return { code: null, discount: 0 };
  }

  if (typeof couponInput !== "string") {
    throw new Error("Coupon code must be a string");
  }

  const code = couponInput.trim().toUpperCase();
  if (!code) {
    return { code: null, discount: 0 };
  }

  if (code !== "WELCOME10") {
    throw new Error("Invalid coupon code");
  }

  if (subtotal < 500) {
    throw new Error("WELCOME10 requires a minimum subtotal of ₹500");
  }

  return {
    code,
    discount: Math.min(Math.round(subtotal * 0.1 * 100) / 100, 500)
  };
};

module.exports = { calculateCouponDiscount };
