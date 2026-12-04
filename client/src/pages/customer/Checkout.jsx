
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Checkout.css";

function Checkout() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
  });

  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [couponCode, setCouponCode] = useState("");
  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate(`/login?from=${encodeURIComponent("/checkout")}`, {
        replace: true,
        state: { from: "/checkout" }
      });
      return;
    }
    let active = true;
    api.get("/cart")
      .then(({ data }) => {
        if (active) setCart(data.cart || { items: [], subtotal: 0 });
      })
      .catch((requestError) => {
        if (active) {
          setCartError(requestError.response?.data?.message || "Unable to load your order summary.");
        }
      })
      .finally(() => {
        if (active) setCartLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setError("");

      const response = await api.post("/orders/checkout", {
        shippingAddress: formData,
        paymentMethod,
        couponCode: couponCode.trim() || undefined,
      });

      // Navigate to confirmation using the created order
      navigate(`/order-success/${response.data.order._id}`, {
        state: { order: response.data.order },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to place your order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const normalizedCoupon = couponCode.trim().toUpperCase();
  const estimatedDiscount = normalizedCoupon === "WELCOME10" && cart.subtotal >= 500
    ? Math.min(Math.round(cart.subtotal * 0.1 * 100) / 100, 500)
    : 0;
  const estimatedTotal = cart.subtotal - estimatedDiscount;

  return (
    <div className="checkout-page">
      <h1>Checkout</h1>
      <p>Enter your delivery details to place your order.</p>

      {error && <div className="checkout-error">{error}</div>}
      {cartError && <div className="checkout-error">{cartError}</div>}

      <form onSubmit={handleSubmit} className="checkout-form">
        <section className="checkout-summary">
          <h2>Order summary</h2>
          {cartLoading ? (
            <p>Loading cart...</p>
          ) : cart.items.length === 0 ? (
            <p>Your cart is empty. <Link to="/products">Browse products</Link></p>
          ) : (
            <>
              {cart.items.map((item) => (
                <div className="checkout-summary-row" key={item.product?._id}>
                  <span>{item.product?.name || "Product"} × {item.quantity}</span>
                  <strong>₹{Number(item.itemSubtotal ?? item.product?.price * item.quantity).toLocaleString("en-IN")}</strong>
                </div>
              ))}
              <label className="coupon-input">
                Coupon code
                <input
                  value={couponCode}
                  onChange={(event) => setCouponCode(event.target.value)}
                  placeholder="WELCOME10"
                  autoComplete="off"
                />
              </label>
              <p className="coupon-hint">WELCOME10: 10% off orders of ₹500 or more, up to ₹500.</p>
              <div className="checkout-summary-row"><span>Subtotal</span><strong>₹{Number(cart.subtotal).toLocaleString("en-IN")}</strong></div>
              <div className="checkout-summary-row"><span>Shipping</span><strong>Free</strong></div>
              <div className="checkout-summary-row"><span>Discount</span><strong>-₹{estimatedDiscount.toLocaleString("en-IN")}</strong></div>
              <div className="checkout-summary-row checkout-estimated-total"><span>Estimated total</span><strong>₹{estimatedTotal.toLocaleString("en-IN")}</strong></div>
            </>
          )}
        </section>

        <h2>Shipping Address</h2>

        <label>Full Name</label>
        <input
          name="fullName"
          value={formData.fullName}
          onChange={handleChange}
          required
        />

        <label>Phone Number</label>
        <input
          name="phone"
          type="tel"
          value={formData.phone}
          onChange={handleChange}
          required
        />

        <label>Address</label>
        <textarea
          name="addressLine"
          value={formData.addressLine}
          onChange={handleChange}
          required
        />

        <label>City</label>
        <input
          name="city"
          value={formData.city}
          onChange={handleChange}
          required
        />

        <label>State</label>
        <input
          name="state"
          value={formData.state}
          onChange={handleChange}
          required
        />

        <label>Postal Code</label>
        <input
          name="postalCode"
          value={formData.postalCode}
          onChange={handleChange}
          required
        />

        <label>Country</label>
        <input
          name="country"
          value={formData.country}
          onChange={handleChange}
          required
        />

        <h2>Payment Method</h2>

        <label className="payment-option">
          <input
            type="radio"
            name="paymentMethod"
            value="cod"
            checked={paymentMethod === "cod"}
            onChange={(event) => setPaymentMethod(event.target.value)}
          />
          Cash on Delivery
        </label>

        <label className="payment-option">
          <input
            type="radio"
            name="paymentMethod"
            value="mock"
            checked={paymentMethod === "mock"}
            onChange={(event) => setPaymentMethod(event.target.value)}
          />
          Mock Payment (simulation only; no real charge)
        </label>

        <button type="submit" disabled={loading || cartLoading || cart.items.length === 0}>
          {loading ? "Placing Order..." : "Place Order"}
        </button>
      </form>
    </div>
  );
}

export default Checkout;
