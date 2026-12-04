
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";

function OrderSuccess() {
  const { orderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login", {
        replace: true,
        state: { from: `/order-success/${orderId}` }
      });
      return;
    }
    if (order) {
      return;
    }

    api.get(`/orders/${orderId}`)
      .then(({ data }) => setOrder(data.order))
      .catch((requestError) => {
        setError(requestError.response?.data?.message || "Unable to load order details.");
      })
      .finally(() => setLoading(false));
  }, [navigate, order, orderId]);

  return (
    <div style={{ maxWidth: "650px", margin: "70px auto", textAlign: "center", padding: "20px" }}>
      <h1>Order Placed Successfully!</h1>
      <p>Thank you for shopping with ShopSphere.</p>

      <h3>Order ID</h3>
      <p>{orderId}</p>
      {loading && <p>Loading order details...</p>}
      {error && <p role="alert">{error}</p>}

      {order && (
        <>
          <h3>Order Total</h3>
          <p>₹{order.total}</p>
          <p>Payment Method: {order.paymentMethod.toUpperCase()}</p>
          <p>Payment Status: {order.paymentStatus.toUpperCase()}</p>
        </>
      )}

      <Link to="/orders">View My Orders</Link>
      <br /><br />
      <Link to="/products">Continue Shopping</Link>
    </div>
  );
}

export default OrderSuccess;
