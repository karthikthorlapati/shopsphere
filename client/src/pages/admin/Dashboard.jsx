import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await api.get("/admin/dashboard");
        setStats({
          ...response.data.stats,
          recentOrders: response.data.recentOrders || [],
        });
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load dashboard statistics."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) return <p className="dashboard-message">Loading dashboard...</p>;

  if (error) {
    return <p className="dashboard-error">{error}</p>;
  }

  if (!stats) {
    return <p className="dashboard-message">No dashboard data available.</p>;
  }

  const cards = [
    {
      title: "Total Revenue",
      value: `₹${Number(stats.totalRevenue || 0).toLocaleString("en-IN")}`,
      icon: "₹",
    },
    {
      title: "Total Orders",
      value: stats.totalOrders ?? 0,
      icon: "📦",
    },
    {
      title: "Total Products",
      value: stats.totalProducts ?? 0,
      icon: "🛍️",
    },
    {
      title: "Total Customers",
      value: stats.totalCustomers ?? 0,
      icon: "👥",
    },
    {
      title: "Pending Orders",
      value: stats.pendingOrders ?? 0,
      icon: "⏳",
    },
  ];

  const signOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/products");
  };

  return (
    <div className="admin-dashboard">
      <div className="dashboard-heading">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Here's an overview of your store.</p>
        </div>
        <div className="dashboard-header-actions">
          <Link to="/">Back to Store</Link>
          <button type="button" onClick={signOut}>Sign Out</button>
        </div>
      </div>

      <nav className="admin-navigation" aria-label="Admin sections">
        <Link to="/admin">Overview</Link>
        <Link to="/admin/products">Products & inventory</Link>
        <Link to="/admin/orders">Orders</Link>
        <Link to="/admin/customers">Customers</Link>
      </nav>

      <div className="dashboard-stats">
        {cards.map((card) => (
          <div className="dashboard-card" key={card.title}>
            <div className="dashboard-card-icon">{card.icon}</div>
            <div>
              <p>{card.title}</p>
              <h2>{card.value}</h2>
            </div>
          </div>
        ))}
      </div>

      <section className="recent-orders">
        <div className="section-heading">
          <h2>Recent Orders</h2>
          <Link to="/admin/orders">View all</Link>
        </div>

        {stats.recentOrders?.length ? (
          <div className="recent-orders-list">
            {stats.recentOrders.map((order) => (
              <div className="recent-order-row" key={order._id}>
                <div>
                  <strong>Order #{order._id}</strong>
                  <p>
                    {order.user?.name ||
                      order.shippingAddress?.fullName ||
                      "Customer"}
                  </p>
                </div>

                <span className="order-status">
                  {order.orderStatus || "pending"}
                </span>

                <strong>
                  ₹{Number(order.total || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="dashboard-message">No recent orders found.</p>
        )}
      </section>
    </div>
  );
}

export default Dashboard;