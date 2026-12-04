
import { Link, useLocation, useParams } from "react-router-dom";

function OrderSuccess() {
  const { orderId } = useParams();
  const location = useLocation();
  const order = location.state?.order;

  return (
    <div style={{ maxWidth: "650px", margin: "70px auto", textAlign: "center", padding: "20px" }}>
      <h1>Order Placed Successfully!</h1>
      <p>Thank you for shopping with ShopSphere.</p>

      <h3>Order ID</h3>
      <p>{orderId}</p>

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
