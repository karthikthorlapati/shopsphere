
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import api from "./services/api";
import Home from "./pages/customer/Home";
import Cart from "./pages/customer/Cart";
import Products from "./pages/customer/Products";
import Login from "./pages/customer/Login";
import Register from "./pages/customer/Register";
import Checkout from "./pages/customer/Checkout";
import OrderSuccess from "./pages/customer/OrderSuccess";
import Orders from "./pages/customer/Orders";
import ProductDetails from "./pages/customer/ProductDetails";
import Dashboard from "./pages/admin/Dashboard";
import AdminManagement from "./pages/admin/AdminManagement";
import "./SiteLayout.css";

function AdminRoute({ children }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    const verifyAdmin = async () => {
      if (!localStorage.getItem("token")) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await api.get("/auth/me");
        if (!active) return;

        if (response.data.user?.role !== "admin") {
          navigate("/products", { replace: true });
          return;
        }

        setStatus("authorized");
      } catch {
        if (active) setStatus("error");
      }
    };

    verifyAdmin();
    return () => {
      active = false;
    };
  }, [navigate]);

  if (status === "checking") return <p className="admin-route-message">Checking access...</p>;
  if (status === "error") return <p className="admin-route-message">Unable to verify admin access. Please try again.</p>;
  return children;
}

function StoreLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("token");
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch (error) {
    console.error("Failed to parse stored user data", error);
    localStorage.removeItem("user");
  }

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/products");
  };

  return (
    <div className="store-shell">
      <div className="announcement-bar">
        Complimentary delivery on every order · Mock checkout, no real charges
      </div>
      <header className="store-header">
        <Link className="store-brand" to="/" aria-label="ShopSphere home">
          <span className="store-brand-mark">S</span>
          <span>shopsphere</span>
        </Link>
        <nav className="store-navigation" aria-label="Main navigation">
          <NavLink to="/products">Shop</NavLink>
          {token && <NavLink to="/orders">My orders</NavLink>}
        </nav>
        <div className="store-actions">
          {user?.role === "admin" && <Link to="/admin">Admin</Link>}
          {token
            ? <button type="button" className="store-signout" onClick={logout}>Sign out</button>
            : <Link to="/login">Sign in</Link>}
          <Link className="store-cart-link" to="/cart">
            Bag <span aria-label="Shopping cart">↗</span>
          </Link>
        </div>
      </header>
      <div key={location.pathname} className="store-page">
        <Outlet />
      </div>
      <footer className="store-footer">
        <Link className="store-brand" to="/">
          <span className="store-brand-mark">S</span>
          <span>shopsphere</span>
        </Link>
        <p>Everyday essentials, thoughtfully selected.</p>
        <span>Secure checkout · Mock payments only</span>
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<StoreLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success/:orderId" element={<OrderSuccess />} />
          <Route path="/orders" element={<Orders />} />
        </Route>
        <Route path="/admin" element={<AdminRoute><Dashboard /></AdminRoute>} />
        <Route path="/admin/products" element={<AdminRoute><AdminManagement section="products" /></AdminRoute>} />
        <Route path="/admin/orders" element={<AdminRoute><AdminManagement section="orders" /></AdminRoute>} />
        <Route path="/admin/customers" element={<AdminRoute><AdminManagement section="customers" /></AdminRoute>} />
        <Route path="*" element={<Navigate to="/products" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
