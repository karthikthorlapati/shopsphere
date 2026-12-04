
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import api from "./services/api";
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

function Home() {
  return <Navigate to="/products" replace />;
}








function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-success/:orderId" element={<OrderSuccess />} />
        <Route path="/orders" element={<Orders />} />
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
