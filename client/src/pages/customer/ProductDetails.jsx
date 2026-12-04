import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import "./ProductDetails.css";

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get(`/products/${id}`)
      .then(({ data }) => {
        if (active) {
          setProduct(data.product);
          setImageFailed(false);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load this product.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const addToCart = async () => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    setAdding(true);
    setError("");
    setMessage("");
    try {
      const { data } = await api.post("/cart", { productId: product._id, quantity: 1 });
      setMessage(data.message || "Added to your cart.");
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }
      setError(requestError.response?.data?.message || "Unable to add this product.");
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <main className="product-detail-state">Loading product...</main>;
  if (error && !product) {
    return <main className="product-detail-state"><p role="alert">{error}</p><Link to="/products">Back to products</Link></main>;
  }
  if (!product) return <main className="product-detail-state"><Link to="/products">Back to products</Link></main>;

  return (
    <main className="product-detail-page">
      <Link to="/products" className="product-back-link">← Back to collection</Link>
      <section className="product-detail-card">
        <div className="product-detail-image">
          {product.images?.[0] && !imageFailed
            ? <img src={product.images[0]} alt={product.name} onError={() => setImageFailed(true)} />
            : <span>{product.name.charAt(0).toUpperCase()}</span>}
        </div>
        <div className="product-detail-info">
          <p className="product-brand">{product.brand || product.category}</p>
          <h1>{product.name}</h1>
          <p className="product-detail-price">₹{Number(product.price).toLocaleString("en-IN")}</p>
          <p className="product-detail-description">{product.description}</p>
          <p className={product.stock > 0 ? "in-stock" : "out-stock"}>
            {product.stock > 0 ? `${product.stock} available` : "Currently out of stock"}
          </p>
          {error && <p className="product-detail-error" role="alert">{error}</p>}
          {message && <p className="product-detail-success" role="status">{message}</p>}
          <button type="button" disabled={adding || product.stock < 1} onClick={addToCart}>
            {adding ? "Adding..." : product.stock > 0 ? "Add to cart" : "Unavailable"}
          </button>
          <Link to="/cart" className="product-cart-link">View cart</Link>
        </div>
      </section>
    </main>
  );
}

export default ProductDetails;
