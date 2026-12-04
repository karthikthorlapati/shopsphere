import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./AdminManagement.css";

const initialProduct = {
  name: "",
  description: "",
  sku: "",
  price: "",
  category: "",
  brand: "",
  stock: "",
  images: "",
};

const nextStatuses = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

function AdminManagement({ section }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [form, setForm] = useState(initialProduct);
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    total: 0
  });
  const [customerSearch, setCustomerSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");

  useEffect(() => {
    let active = true;

    const endpoint = {
      products: "/products/admin/all?limit=50&status=all",
      orders: "/orders/admin/all?limit=50",
      customers: "/admin/customers?limit=50",
    }[section];

    api.get(endpoint)
      .then(({ data }) => {
        if (!active) return;
        if (section === "products") setProducts(data.products || []);
        if (section === "orders") setOrders(data.orders || []);
        if (section === "customers") setCustomers(data.customers || []);
        if (data.pagination) {
          setPagination({
            currentPage: data.pagination.currentPage || data.pagination.page || 1,
            totalPages: data.pagination.totalPages || 1,
            total: data.pagination.totalProducts || data.pagination.totalOrders || data.pagination.total || 0
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || `Unable to load ${section}.`);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section]);

  const updateProductField = (event) => {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      images: form.images.split(",").map((image) => image.trim()).filter(Boolean),
    };

    try {
      if (editingProduct) {
        const { data } = await api.patch(`/products/${editingProduct._id}`, payload);
        setProducts((current) => current.map((product) => (
          product._id === editingProduct._id ? data.product : product
        )));
        setMessage("Product updated.");
      } else {
        const { data } = await api.post("/products", payload);
        setProducts((current) => [data.product, ...current]);
        setMessage("Product created.");
      }

      setForm(initialProduct);
      setEditingProduct(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  const editProduct = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description,
      sku: product.sku,
      price: String(product.price),
      category: product.category,
      brand: product.brand || "",
      stock: String(product.stock),
      images: (product.images || []).join(", "),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deactivateProduct = async (product) => {
    if (!window.confirm(`Deactivate ${product.name}?`)) return;
    setError("");
    setMessage("");
    try {
      const { data } = await api.delete(`/products/${product._id}`);
      setProducts((current) => current.map((item) => (
        item._id === product._id ? data.product : item
      )));
      setMessage("Product deactivated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to deactivate product.");
    }
  };

  const reactivateProduct = async (product) => {
    setError("");
    setMessage("");
    try {
      const { data } = await api.patch(`/products/${product._id}`, { isActive: true });
      setProducts((current) => current.map((item) => (
        item._id === product._id ? data.product : item
      )));
      setMessage("Product reactivated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to reactivate product.");
    }
  };

  const updateOrderStatus = async (orderId, orderStatus) => {
    setError("");
    setMessage("");
    try {
      const { data } = await api.patch(`/orders/admin/${orderId}/status`, { orderStatus });
      setOrders((current) => current.map((order) => (
        order._id === orderId ? data.order : order
      )));
      setMessage("Order status updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update order.");
    }
  };

  const viewCustomer = async (customerId) => {
    setError("");
    setSelectedCustomer(null);
    try {
      const { data } = await api.get(`/admin/customers/${customerId}`);
      setSelectedCustomer(data.customer);
      setCustomerOrders(data.orders || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load customer details.");
    }
  };

  const loadCustomerPage = async (page = 1) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/admin/customers", {
        params: { page, limit: 50, search: customerSearch || undefined }
      });
      setCustomers(data.customers || []);
      setPagination({
        currentPage: data.pagination.page,
        totalPages: data.pagination.totalPages,
        total: data.pagination.total
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load customers.");
    } finally {
      setLoading(false);
    }
  };

  const loadOrderPage = async (page = 1, status = orderStatusFilter) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/orders/admin/all", {
        params: { page, limit: 50, status: status || undefined }
      });
      setOrders(data.orders || []);
      setPagination({
        currentPage: data.pagination.currentPage,
        totalPages: data.pagination.totalPages,
        total: data.pagination.totalOrders
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  };

  const completePayment = async (orderId) => {
    setError("");
    setMessage("");
    try {
      const { data } = await api.patch(`/orders/admin/${orderId}/payment`);
      setOrders((current) => current.map((order) => (
        order._id === orderId ? data.order : order
      )));
      setMessage("Payment recorded.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update payment.");
    }
  };

  const headings = {
    products: "Products & inventory",
    orders: "Order management",
    customers: "Customer management",
  };

  const signOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/products");
  };

  return (
    <main className="admin-management">
      <header className="admin-management-header">
        <div>
          <p className="admin-kicker">SHOPSPHERE ADMIN</p>
          <h1>{headings[section]}</h1>
        </div>
        <div className="admin-header-actions">
          <Link to="/">Back to Store</Link>
          <button type="button" onClick={signOut}>Sign Out</button>
        </div>
      </header>

      <nav className="admin-navigation" aria-label="Admin sections">
        <Link to="/admin">Overview</Link>
        <Link to="/admin/products">Products & inventory</Link>
        <Link to="/admin/orders">Orders</Link>
        <Link to="/admin/customers">Customers</Link>
      </nav>

      {error && <p className="admin-feedback admin-feedback-error" role="alert">{error}</p>}
      {message && <p className="admin-feedback admin-feedback-success" role="status">{message}</p>}
      {loading ? (
        <p className="admin-loading">Loading {section}...</p>
      ) : (
        <>
          {section === "products" && (
            <>
              <form className="admin-product-form" onSubmit={saveProduct}>
                <h2>{editingProduct ? "Edit product" : "Add a product"}</h2>
                <div className="admin-form-grid">
                  <label>Product name<input name="name" value={form.name} onChange={updateProductField} minLength="2" maxLength="100" required /></label>
                  <label>SKU<input name="sku" value={form.sku} onChange={updateProductField} required /></label>
                  <label>Price (₹)<input name="price" type="number" min="0" step="0.01" value={form.price} onChange={updateProductField} required /></label>
                  <label>Stock<input name="stock" type="number" min="0" step="1" value={form.stock} onChange={updateProductField} required /></label>
                  <label>Category<input name="category" value={form.category} onChange={updateProductField} required /></label>
                  <label>Brand<input name="brand" value={form.brand} onChange={updateProductField} /></label>
                  <label className="admin-form-wide">Description<textarea name="description" value={form.description} onChange={updateProductField} maxLength="2000" required /></label>
                  <label className="admin-form-wide">Image URLs (comma separated)<input name="images" value={form.images} onChange={updateProductField} /></label>
                </div>
                <div className="admin-form-actions">
                  <button type="submit" disabled={saving}>{saving ? "Saving..." : editingProduct ? "Save changes" : "Create product"}</button>
                  {editingProduct && <button type="button" className="admin-button-secondary" onClick={() => { setEditingProduct(null); setForm(initialProduct); }}>Cancel edit</button>}
                </div>
              </form>

              <section className="admin-table-card">
                <h2>Active products</h2>
                {products.filter((product) => product.isActive).length === 0 ? <p className="admin-empty">No active products found.</p> : (
                  <div className="admin-table-scroll">
                    <table>
                      <thead><tr><th>Product</th><th>SKU</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                      <tbody>{products.filter((product) => product.isActive).map((product) => (
                        <tr key={product._id}>
                          <td>{product.name}<small>{product.category}</small></td>
                          <td>{product.sku}</td>
                          <td>₹{Number(product.price).toLocaleString("en-IN")}</td>
                          <td>{product.stock}</td>
                          <td className="admin-row-actions">
                            <button type="button" onClick={() => editProduct(product)}>Edit / inventory</button>
                            <button type="button" className="admin-button-danger" onClick={() => deactivateProduct(product)}>Deactivate</button>
                          </td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </section>
              <section className="admin-table-card">
                <h2>Inactive products</h2>
                {products.filter((product) => !product.isActive).length === 0 ? (
                  <p className="admin-empty">No inactive products found.</p>
                ) : (
                  <div className="admin-table-scroll">
                    <table>
                      <thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th>Actions</th></tr></thead>
                      <tbody>{products.filter((product) => !product.isActive).map((product) => (
                        <tr key={product._id}>
                          <td>{product.name}<small>{product.category}</small></td>
                          <td>{product.sku}</td>
                          <td>{product.stock}</td>
                          <td className="admin-row-actions">
                            <button type="button" onClick={() => editProduct(product)}>Edit</button>
                            <button type="button" onClick={() => reactivateProduct(product)}>Reactivate</button>
                          </td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {section === "orders" && (
            <section className="admin-table-card">
              <h2>Orders</h2>
              <label>
                Filter by status
                <select
                  value={orderStatusFilter}
                  onChange={(event) => {
                    setOrderStatusFilter(event.target.value);
                    loadOrderPage(1, event.target.value);
                  }}
                >
                  <option value="">All statuses</option>
                  {["pending","confirmed","processing","shipped","delivered","cancelled"].map((status) => (
                    <option value={status} key={status}>{status}</option>
                  ))}
                </select>
              </label>
              {orders.length === 0 ? <p className="admin-empty">No orders found.</p> : (
                <div className="admin-table-scroll">
                  <table>
                    <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
                    <tbody>{orders.map((order) => {
                      const transitions = nextStatuses[order.orderStatus] || [];
                      return (
                        <tr key={order._id}>
                          <td>#{order._id.slice(-8)}<small>{new Date(order.createdAt).toLocaleDateString("en-IN")}</small></td>
                          <td>{order.user?.name || order.shippingAddress?.fullName || "Customer"}<small>{order.user?.email}</small></td>
                          <td>₹{Number(order.total).toLocaleString("en-IN")}</td>
                          <td>
                            {order.paymentMethod?.toUpperCase()}<small>{order.paymentStatus}</small>
                            {order.paymentMethod === "cod" && order.paymentStatus !== "paid" && order.paymentStatus !== "refunded" && (
                              <button type="button" onClick={() => completePayment(order._id)}>Mark paid</button>
                            )}
                          </td>
                          <td>
                            <span className="admin-status">{order.orderStatus}</span>
                            {transitions.length > 0 && (
                              <select aria-label={`Update order ${order._id} status`} value="" onChange={(event) => updateOrderStatus(order._id, event.target.value)}>
                                <option value="" disabled>Change status</option>
                                {transitions.map((status) => <option value={status} key={status}>{status}</option>)}
                              </select>
                            )}
                          </td>
                        </tr>
                      );
                    })}</tbody>
                  </table>
                </div>
              )}
              <div className="pagination">
                <button type="button" disabled={pagination.currentPage <= 1} onClick={() => loadOrderPage(pagination.currentPage - 1)}>Previous</button>
                <span>Page {pagination.currentPage} of {pagination.totalPages}</span>
                <button type="button" disabled={pagination.currentPage >= pagination.totalPages} onClick={() => loadOrderPage(pagination.currentPage + 1)}>Next</button>
              </div>
            </section>
          )}

          {section === "customers" && (
            <div className="admin-customer-layout">
              <section className="admin-table-card">
                <h2>Customers</h2>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    loadCustomerPage(1);
                  }}
                >
                  <input
                    type="search"
                    value={customerSearch}
                    onChange={(event) => setCustomerSearch(event.target.value)}
                    placeholder="Search customers"
                  />
                  <button type="submit">Search</button>
                </form>
                {customers.length === 0 ? <p className="admin-empty">No customers found.</p> : (
                  <div className="admin-table-scroll">
                    <table>
                      <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Details</th></tr></thead>
                      <tbody>{customers.map((customer) => (
                        <tr key={customer._id}>
                          <td>{customer.name}</td>
                          <td>{customer.email}</td>
                          <td>{new Date(customer.createdAt).toLocaleDateString("en-IN")}</td>
                          <td><button type="button" onClick={() => viewCustomer(customer._id)}>View orders</button></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
                <div className="pagination">
                  <button type="button" disabled={pagination.currentPage <= 1} onClick={() => loadCustomerPage(pagination.currentPage - 1)}>Previous</button>
                  <span>Page {pagination.currentPage} of {pagination.totalPages}</span>
                  <button type="button" disabled={pagination.currentPage >= pagination.totalPages} onClick={() => loadCustomerPage(pagination.currentPage + 1)}>Next</button>
                </div>
              </section>
              {selectedCustomer && (
                <section className="admin-table-card">
                  <h2>{selectedCustomer.name}</h2>
                  <p>{selectedCustomer.email}</p>
                  <h3>Order history</h3>
                  {customerOrders.length === 0 ? <p className="admin-empty">No orders.</p> : customerOrders.map((order) => (
                    <div className="admin-customer-order" key={order._id}>
                      <span>#{order._id.slice(-8)} · {order.orderStatus}</span>
                      <strong>₹{Number(order.total).toLocaleString("en-IN")}</strong>
                    </div>
                  ))}
                </section>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default AdminManagement;
