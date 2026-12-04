import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import "./Home.css";

function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api.get("/products", { params: { sort: "newest", limit: 3 } })
      .then(({ data }) => {
        if (active) setProducts(data.products || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Featured products are temporarily unavailable.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    api.get("/products/categories")
      .then(({ data }) => {
        if (active) setCategories(data.categories || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Categories are temporarily unavailable.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="home-eyebrow">A LITTLE BETTER, EVERY DAY</p>
          <h1>Good things for the way you live.</h1>
          <p className="home-intro">
            Discover practical favourites, chosen to make everyday moments feel a bit more considered.
          </p>
          <div className="home-hero-actions">
            <Link to="/products" className="home-primary-button">Explore the collection <span>→</span></Link>
            <span className="home-delivery-note">Free delivery · Easy returns</span>
          </div>
          <div className="home-offer">
            <span className="home-offer-icon">✳</span>
            <span><strong>A welcome treat</strong><br />Use WELCOME10 for 10% off orders over ₹500.</span>
          </div>
        </div>
        <div className="home-hero-art" aria-label="Featured products">
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
          <div className="hero-product-card hero-product-card-back">
            <span className="hero-card-tag">THE DAILY EDIT</span>
            <span className="hero-card-number">01</span>
          </div>
          <div className="hero-product-card hero-product-card-front">
            <span className="hero-card-spark">✳</span>
            <span className="hero-card-caption">Find your<br />new favourite.</span>
          </div>
          <span className="hero-art-note">GOOD DESIGN, GOOD DAYS</span>
        </div>
      </section>

      <section className="home-category-section">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">BROWSE BY CATEGORY</p>
            <h2>Find your kind of good.</h2>
          </div>
          <Link to="/products">View everything <span>→</span></Link>
        </div>
        <div className="home-category-list">
          {categories.length ? categories.map((category, index) => (
            <Link
              to={`/products?category=${encodeURIComponent(category)}`}
              className={`home-category-card home-category-tone-${index % 4}`}
              key={category}
            >
              <span className="home-category-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="home-category-name">{category}</span>
              <span className="home-category-arrow">↗</span>
            </Link>
          )) : (
            <Link to="/products" className="home-category-card home-category-tone-0">
              <span className="home-category-index">01</span>
              <span className="home-category-name">Shop all products</span>
              <span className="home-category-arrow">↗</span>
            </Link>
          )}
        </div>
      </section>

      <section className="home-featured-section">
        <div className="home-section-heading">
          <div>
            <p className="home-eyebrow">A FEW GOOD PICKS</p>
            <h2>Customer favourites.</h2>
          </div>
          <Link to="/products">Shop the collection <span>→</span></Link>
        </div>
        {error && <p className="home-error" role="status">{error}</p>}
        {loading ? (
          <p className="home-loading">Finding the good stuff...</p>
        ) : products.length ? (
          <div className="home-featured-grid">
            {products.map((product) => (
              <Link className="home-featured-card" to={`/products/${product._id}`} key={product._id}>
                <div className="home-featured-image">
                  {product.images?.[0]
                    ? <img src={product.images[0]} alt={product.name} onError={(event) => { event.currentTarget.style.display = "none"; }} />
                    : <span>{product.name.charAt(0)}</span>}
                  <span className="home-featured-category">{product.category}</span>
                </div>
                <div className="home-featured-meta">
                  <div><p>{product.brand}</p><h3>{product.name}</h3></div>
                  <strong>₹{Number(product.price).toLocaleString("en-IN")}</strong>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="home-empty">
            <p>The collection is getting ready.</p>
            <Link to="/products">Browse all products</Link>
          </div>
        )}
      </section>
    </main>
  );
}

export default Home;
