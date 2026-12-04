
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Orders.css";

function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch customer's order history
  const fetchOrders = useCallback(async () => {
    try {
      const response = await api.get("/orders/my-orders");
      setOrders(response.data.orders || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your orders."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login", {
        replace: true,
        state: { from: "/orders" }
      });
      return;
    }
    let active = true;
    api.get("/orders/my-orders")
      .then(({ data }) => {
        if (active) {
          setOrders(data.orders || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load your orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  // Fetch details of one order
  const viewOrderDetails = async (orderId) => {
    try {
      setError("");

      const response = await api.get(`/orders/${orderId}`);
      setSelectedOrder(response.data.order);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load order details."
      );
    }
  };

  // Cancel an eligible order
  const cancelOrder = async (orderId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);
      setError("");

      await api.patch(`/orders/${orderId}/cancel`);

      setSelectedOrder(null);
      await fetchOrders();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to cancel this order."
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="orders-message">Loading your orders...</div>;
  }

  return (
    <div className="orders-page">
      <div className="orders-header">
        <div>
          <h1>My Orders</h1>
          <p>Track and manage your purchases.</p>
        </div>

        <Link to="/products" className="shop-more-btn">
          Continue Shopping
        </Link>
      </div>

      {error && <p className="orders-error">{error}</p>}

      {orders.length === 0 ? (
        <div className="no-orders">
          <h2>No orders yet</h2>
          <p>Your placed orders will appear here.</p>
          <Link to="/products">Explore Products</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div className="order-card" key={order._id}>
              <div className="order-card-header">
                <div>
                  <span className="order-label">Order ID</span>
                  <strong>{order._id}</strong>
                </div>

                <span className={`order-status ${order.orderStatus}`}>
                  {order.orderStatus}
                </span>
              </div>

              <div className="order-info">
                <div>
                  <span className="order-label">Order Date</span>
                  <strong>
                    {new Date(order.createdAt).toLocaleDateString("en-IN")}
                  </strong>
                </div>

                <div>
                  <span className="order-label">Total Amount</span>
                  <strong>₹{order.total}</strong>
                </div>

                <div>
                  <span className="order-label">Payment</span>
                  <strong>
                    {order.paymentMethod?.toUpperCase()} -{" "}
                    {order.paymentStatus?.toUpperCase()}
                  </strong>
                </div>
              </div>

              <div className="order-actions">
                <button
                  onClick={() => viewOrderDetails(order._id)}
                >
                  View Details
                </button>

                {["pending", "confirmed", "processing"].includes(
                  order.orderStatus
                ) && (
                  <button
                    className="cancel-order-btn"
                    disabled={actionLoading}
                    onClick={() => cancelOrder(order._id)}
                  >
                    {actionLoading ? "Please wait..." : "Cancel Order"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedOrder && (
        <div className="order-details">
          <div className="details-header">
            <h2>Order Details</h2>
            <button onClick={() => setSelectedOrder(null)}>
              Close
            </button>
          </div>

          <p><strong>Order ID:</strong> {selectedOrder._id}</p>
          <p>
            <strong>Order Status:</strong>{" "}
            {selectedOrder.orderStatus}
          </p>

          <h3>Products</h3>

          {selectedOrder.items?.map((item, index) => (
            <div className="detail-item" key={item.product || index}>
              <div>
                <strong>{item.name}</strong>
                <p>Quantity: {item.quantity}</p>
              </div>
              <strong>₹{item.itemSubtotal}</strong>
            </div>
          ))}

          <h3>Shipping Address</h3>
          <p>{selectedOrder.shippingAddress?.fullName}</p>
          <p>{selectedOrder.shippingAddress?.addressLine}</p>
          <p>
            {selectedOrder.shippingAddress?.city},{" "}
            {selectedOrder.shippingAddress?.state} -{" "}
            {selectedOrder.shippingAddress?.postalCode}
          </p>
          <p>Phone: {selectedOrder.shippingAddress?.phone}</p>

          <div className="details-total">
            <span>Subtotal</span>
            <strong>₹{selectedOrder.subtotal}</strong>
          </div>

          <div className="details-total">
            <span>Shipping</span>
            <strong>₹{selectedOrder.shippingFee}</strong>
          </div>

          <div className="details-total">
            <span>Discount</span>
            <strong>₹{selectedOrder.discount}</strong>
          </div>

          <div className="details-total final-total">
            <span>Total</span>
            <strong>₹{selectedOrder.total}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export default Orders;
