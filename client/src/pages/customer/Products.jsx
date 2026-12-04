import { useEffect, useState } from "react";
import api from "../../services/api";
import "./Products.css";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
function Products() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "";

const [addingProductId, setAddingProductId] = useState(null);
const [cartMessage, setCartMessage] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalProducts: 0,
  });

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(searchParams.get("sort") || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  const fetchProducts = async (page = 1) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products", {
        params: {
          search: search || undefined,
          category: category || undefined,
          sort: sort || undefined,
          page,
          limit: 10,
        },
      });

      setProducts(response.data.products || []);
      setPagination(
        response.data.pagination || {
          currentPage: page,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    api.get("/products/categories")
      .then(({ data }) => {
        if (active) setCategories(data.categories || []);
      })
      .catch((requestError) => {
        if (active) {
          setCategoryError(requestError.response?.data?.message || "Unable to load categories.");
        }
      });

    api.get("/products", {
      params: {
        category: initialCategory || undefined,
        page: 1,
        limit: 10,
      },
    })
      .then((response) => {
        if (!active) return;
        setProducts(response.data.products || []);
        setPagination(response.data.pagination || {
          currentPage: 1,
          totalPages: 1,
        });
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Unable to load products.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialCategory]);

  const handleSearch = (event) => {
    event.preventDefault();
    fetchProducts(1);
  };

  const handleCategoryChange = (event) => {
    const selectedCategory = event.target.value;
    setCategory(selectedCategory);
    const nextParams = new URLSearchParams(searchParams);
    if (selectedCategory) nextParams.set("category", selectedCategory);
    else nextParams.delete("category");
    setSearchParams(nextParams);
    fetchProductsWithFilters(selectedCategory, sort);
  };

  const handleSortChange = (event) => {
    const selectedSort = event.target.value;
    setSort(selectedSort);
    const nextParams = new URLSearchParams(searchParams);
    if (selectedSort) nextParams.set("sort", selectedSort);
    else nextParams.delete("sort");
    setSearchParams(nextParams);
    fetchProductsWithFilters(category, selectedSort);
  };

  const fetchProductsWithFilters = async (selectedCategory, selectedSort) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products", {
        params: {
          search: search || undefined,
          category: selectedCategory || undefined,
          sort: selectedSort || undefined,
          page: 1,
          limit: 10,
        },
      });

      setProducts(response.data.products || []);
      setPagination(response.data.pagination || {
        currentPage: 1,
        totalPages: 1,
      });
    } catch (err) {
  console.error("PRODUCT API ERROR:", err);
  console.error("ERROR RESPONSE:", err.response?.data);
  console.error("REQUEST URL:", err.config?.url);

  setError(
    err.response?.data?.message || err.message || "Unable to load products."
  );
} finally {
  setLoading(false);
}
  };
   const handleAddToCart = async (product) => {
  const token = localStorage.getItem("token");

  // Authentication check
  if (!token) {
    navigate("/login");
    return;
  }

  try {
    setAddingProductId(product._id);
    setCartMessage("");

    const response = await api.post("/cart", {
      productId: product._id,
      quantity: 1,
    });

    setCartMessage(response.data.message || "Product added to cart!");
  } catch (error) {
    console.error("Add to cart error:", error);

    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      navigate("/login");
      return;
    }

    setCartMessage(
      error.response?.data?.message || "Unable to add product to cart."
    );
  } finally {
    setAddingProductId(null);
  }
};
  return (
    <main className="products-page">
      <section className="products-heading">
        <div>
          <p className="eyebrow">SHOPSPHERE COLLECTION</p>
          <h1>Find your next favourite.</h1>
          <p className="subtitle">
            Explore our collection of carefully selected products.
          </p>
        </div>
        <span className="product-count">
          {pagination.totalProducts} products
        </span>
      </section>

      <section className="product-toolbar">
        <form className="search-form" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <select value={category} onChange={handleCategoryChange}>
          <option value="">All categories</option>
          {categories.map((categoryName) => (
            <option value={categoryName} key={categoryName}>{categoryName}</option>
          ))}
        </select>

        <select value={sort} onChange={handleSortChange}>
          <option value="">Default sorting</option>
          <option value="price_asc">Price: Low to high</option>
          <option value="price_desc">Price: High to low</option>
          <option value="newest">Newest</option>
          <option value="name_asc">Name: A to Z</option>
          <option value="name_desc">Name: Z to A</option>
        </select>
      </section>

      {categoryError && <p className="error-message">{categoryError}</p>}
      {loading && <p className="status-message">Loading products...</p>}

      {error && <p className="error-message">{error}</p>}

      {!loading && !error && products.length === 0 && (
        <div className="empty-state">
          <h2>No products found</h2>
          <p>Try changing your search or category.</p>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <>
                    {cartMessage && (
            <p className="cart-message">
                {cartMessage}
            </p>
            )}
          <section className="product-grid">
            {products.map((product) => (
              <article className="product-card" key={product._id}>
                <div className="product-image">
                  {product.images?.[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : null}
                  <span className="image-fallback">
                    {product.name?.charAt(0).toUpperCase()}
                  </span>
                  <span className="category-tag">{product.category}</span>
                </div>

                <div className="product-info">
                  <p className="product-brand">{product.brand}</p>
                  <h2>{product.name}</h2>
                  <Link className="product-details-link" to={`/products/${product._id}`}>
                    View details
                  </Link>
                  <p className="product-description">
                    {product.description}
                  </p>

                  <div className="product-bottom">
                    <strong>₹{product.price.toLocaleString("en-IN")}</strong>
                    <span className={product.stock > 0 ? "in-stock" : "out-stock"}>
                      {product.stock > 0
                        ? `${product.stock} in stock`
                        : "Out of stock"}
                    </span>
                  </div>

                    <button
                className="add-cart-button"
                disabled={product.stock <= 0 || addingProductId === product._id}
                onClick={() => handleAddToCart(product)}
                >
                {addingProductId === product._id
                    ? "Adding..."
                    : product.stock > 0
                    ? "Add to cart"
                    : "Unavailable"}
                </button>
                </div>
              </article>
            ))}
          </section>

          <div className="pagination">
            <button
              disabled={pagination.currentPage <= 1}
              onClick={() => fetchProducts(pagination.currentPage - 1)}
            >
              Previous
            </button>

            <span>
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <button
              disabled={pagination.currentPage >= pagination.totalPages}
              onClick={() => fetchProducts(pagination.currentPage + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </main>
  );
}

export default Products;