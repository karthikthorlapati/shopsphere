
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Cart.css";

function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState({ items: [], subtotal: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingProduct, setUpdatingProduct] = useState(null);

  // Fetch the logged-in customer's cart
  const fetchCart = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login", { replace: true, state: { from: "/cart" } });
        return;
      }

      const response = await api.get("/cart");

      setCart(response.data.cart || { items: [], subtotal: 0 });
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your cart."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    let active = true;
    if (!localStorage.getItem("token")) {
      navigate("/login", { replace: true, state: { from: "/cart" } });
      return () => {
        active = false;
      };
    }

    api.get("/cart")
      .then(({ data }) => {
        if (active) {
          setCart(data.cart || { items: [], subtotal: 0 });
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load your cart.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  // Update product quantity
  const updateQuantity = async (productId, quantity) => {
    try {
      setUpdatingProduct(productId);
      setError("");

      const response = await api.patch(`/cart/${productId}`, {
        quantity,
      });

      setCart(response.data.cart || { items: [], subtotal: 0 });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update quantity."
      );
    } finally {
      setUpdatingProduct(null);
    }
  };

  // Remove a product from the cart
  const removeItem = async (productId) => {
    try {
      setUpdatingProduct(productId);
      setError("");

      await api.delete(`/cart/${productId}`);

      await fetchCart();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to remove product."
      );
    } finally {
      setUpdatingProduct(null);
    }
  };

  // Clear the entire cart
  const clearCart = async () => {
    try {
      setError("");

      await api.delete("/cart/clear");

      setCart({ items: [], subtotal: 0 });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to clear cart."
      );
    }
  };

  if (loading) {
    return <div className="cart-message">Loading your cart...</div>;
  }

  return (
    <div className="cart-page">
      <div className="cart-header">
        <div>
          <h1>Your Shopping Cart</h1>
          <p>Review your products before checkout.</p>
        </div>

        {cart.items.length > 0 && (
          <button className="clear-cart-btn" onClick={clearCart}>
            Clear Cart
          </button>
        )}
      </div>

      {error && <p className="cart-error">{error}</p>}

      {cart.items.length === 0 ? (
        <div className="empty-cart">
          <h2>Your cart is empty</h2>
          <p>Explore our collection and add your favourite products.</p>
          <button onClick={() => navigate("/products")}>
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.items.map((item) => {
              const product = item.product;
              const productId = product?._id;

              return (
                <div className="cart-item" key={productId}>
                  <div className="cart-product-image">
                    {product?.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                      />
                    ) : (
                      <span>{product?.name?.charAt(0) || "P"}</span>
                    )}
                  </div>

                  <div className="cart-product-info">
                    <h3>{product?.name}</h3>
                    <p>{product?.brand}</p>
                    <strong>₹{product?.price}</strong>

                    <button
                      className="remove-btn"
                      disabled={updatingProduct === productId}
                      onClick={() => removeItem(productId)}
                    >
                      Remove
                    </button>
                  </div>

                  <div className="quantity-control">
                    <button
                      disabled={
                        item.quantity <= 1 ||
                        updatingProduct === productId
                      }
                      onClick={() =>
                        updateQuantity(productId, item.quantity - 1)
                      }
                    >
                      −
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      disabled={updatingProduct === productId}
                      onClick={() =>
                        updateQuantity(productId, item.quantity + 1)
                      }
                    >
                      +
                    </button>
                  </div>

                  <div className="item-subtotal">
                    ₹{item.itemSubtotal}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cart-summary">
            <h2>Order Summary</h2>

            <div className="summary-row">
              <span>Subtotal</span>
              <strong>₹{cart.subtotal}</strong>
            </div>

            <div className="summary-row">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>

            <div className="summary-total">
              <span>Subtotal</span>
              <strong>₹{cart.subtotal}</strong>
            </div>

            <button
              className="checkout-btn"
              onClick={() => navigate("/checkout")}
            >
              Proceed to Checkout
            </button>

            <button
              className="continue-btn"
              onClick={() => navigate("/products")}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Cart;
