import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "../../components/Icon";
import ProductCard from "../../components/ProductCard";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getProducts } from "../../services/api";

const Products = () => {
  const location = useLocation();
  const handleAuthError = useAuthErrorHandler();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  // Set by the add / edit form after it saves.
  const notice = location.state?.message;

  useEffect(() => {
    let cancelled = false;
    getProducts()
      .then((data) => {
        if (!cancelled) setProducts(data);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.message || "Could not load your products.");
      });
    return () => {
      cancelled = true;
    };
  }, [handleAuthError]);

  const categories = useMemo(
    () => (products ? [...new Set(products.map((p) => p.category.trim()))].sort((a, b) => a.localeCompare(b)) : []),
    [products],
  );

  const visible = useMemo(() => {
    if (!products) return [];
    const term = search.trim().toLowerCase();
    return products.filter(
      (p) => (!term || p.name.toLowerCase().includes(term)) && (!category || p.category.trim() === category),
    );
  }, [products, search, category]);

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>My products</h1>
          <p>What buyers can see from you.</p>
        </div>
        <Link to="/dashboard/products/new" className="btn btn-accent">
          <Icon name="plus" />
          Add a product
        </Link>
      </div>

      {notice && <div className="success">{notice}</div>}
      {error && <div className="error">{error}</div>}
      {!products && !error && <p className="muted">Loading your products...</p>}

      {products && products.length === 0 && (
        <div className="empty">
          <Icon name="box" size={36} />
          <h2>Nothing listed yet</h2>
          <p>Add your first product so buyers can find it.</p>
          <Link to="/dashboard/products/new" className="btn btn-primary">
            Add a product
          </Link>
        </div>
      )}

      {products && products.length > 0 && (
        <>
          <div className="toolbar">
            <input
              type="search"
              className="form-input"
              placeholder="Search by name"
              aria-label="Search products by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="form-input"
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {visible.length === 0 ? (
            <p className="muted">No product matches. Try a different name or category.</p>
          ) : (
            <div className="product-grid">
              {visible.map((product) => (
                <ProductCard key={product.productId} product={product} />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
};

export default Products;
