import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ProductImage from "../../components/ProductImage";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getCart, getProduct, setCartItem } from "../../services/api";
import { formatDate, formatQuantity, formatRupees } from "../../utils/format";

// The photo's id is the last part of its URL: /api/v1/products/27/images/<imageId>
const imageIdOf = (url) => url.split("/").pop();

// One product in full, with all of its photos. Buyers only.
const ProductDetail = () => {
  const { id } = useParams();
  const handleAuthError = useAuthErrorHandler();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [chosenId, setChosenId] = useState(null);
  // How much of this product is already in the cart (null until the cart has loaded).
  const [inCart, setInCart] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [cartError, setCartError] = useState("");
  const [cartNotice, setCartNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getProduct(id)
      .then((data) => {
        if (!cancelled) setProduct(data);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.status === 404 ? "This product was not found." : err.message || "Could not load the product.");
      });
    return () => {
      cancelled = true;
    };
  }, [id, handleAuthError]);

  useEffect(() => {
    let cancelled = false;
    getCart()
      .then((cart) => {
        if (cancelled) return;
        const line = cart.items.find((item) => String(item.productId) === String(id));
        setInCart(line ? Number(line.quantity) : 0);
        if (line) setQuantity(String(Number(line.quantity)));
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setInCart(0); // the product page still works without the cart
      });
    return () => {
      cancelled = true;
    };
  }, [id, handleAuthError]);

  const handleAddToCart = async (e) => {
    e.preventDefault();
    setCartNotice("");
    if (!/^\d+(\.\d{1,3})?$/.test(quantity) || Number(quantity) <= 0) {
      setCartError("Enter a quantity above 0, with at most 3 decimals.");
      return;
    }
    if (Number(quantity) > Number(product.quantity)) {
      setCartError(`Only ${formatQuantity(product.quantity)} ${product.unit} in stock.`);
      return;
    }
    setCartError("");
    setSaving(true);
    try {
      await setCartItem(product.productId, Number(quantity));
      setInCart(Number(quantity));
      setCartNotice(`${product.name} is in your cart.`);
    } catch (err) {
      if (!handleAuthError(err)) setCartError(err.message || "Could not update the cart.");
    }
    setSaving(false);
  };

  const back = (
    <Link to="/dashboard/browse" className="btn btn-back">
      Back to products
    </Link>
  );

  if (error) {
    return (
      <>
        <div className="error">{error}</div>
        {back}
      </>
    );
  }
  if (!product) return <p className="muted">Loading the product...</p>;

  const imageIds = (product.imageUrls || []).map(imageIdOf);
  const shownId = chosenId && imageIds.includes(chosenId) ? chosenId : imageIds[0];
  const place = [product.sellerCity, product.sellerState].filter(Boolean).join(", ");
  const inStock = Number(product.quantity) > 0;

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>{product.name}</h1>
          <p>
            {product.category}
            {product.productType && product.productType !== product.category ? ` · ${product.productType}` : ""}
          </p>
        </div>
        {back}
      </div>

      <div className="detail">
        <div className="panel">
          <div className="upload-preview">
            <ProductImage key={`${product.productId}-${shownId}`} productId={product.productId} imageId={shownId} alt={product.name} />
          </div>
          {imageIds.length > 1 && (
            <div className="thumb-row">
              {imageIds.map((imageId, index) => (
                <button
                  key={imageId}
                  type="button"
                  className={`thumb${imageId === shownId ? " is-active" : ""}`}
                  aria-label={`Show photo ${index + 1}`}
                  onClick={() => setChosenId(imageId)}
                >
                  <ProductImage productId={product.productId} imageId={imageId} alt={`${product.name} photo ${index + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="crate-stamp">
            <span className="crate-price">{formatRupees(product.price)}</span>
            <span className="crate-unit">per {product.unit}</span>
          </div>
          <p className="crate-stock">{inStock ? `${formatQuantity(product.quantity)} ${product.unit} in stock` : "Out of stock"}</p>

          {product.description && <p>{product.description}</p>}

          {inStock && (
            <form className="cart-add" onSubmit={handleAddToCart} noValidate>
              <label htmlFor="cart-quantity">Quantity ({product.unit})</label>
              <div className="toolbar">
                <input
                  id="cart-quantity"
                  className="form-input"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setCartError("");
                    setCartNotice("");
                  }}
                />
                <button type="submit" className="btn btn-accent" disabled={saving || inCart === null}>
                  {saving ? "Saving..." : inCart ? "Update cart" : "Add to cart"}
                </button>
              </div>
              {cartError && <p className="field-error">{cartError}</p>}
              {cartNotice && (
                <p className="muted">
                  {cartNotice} <Link to="/dashboard/cart">View cart</Link>
                </p>
              )}
            </form>
          )}

          <dl className="info-list">
            <dt>Sold from</dt>
            <dd>{place || "-"}</dd>
            <dt>Pincode</dt>
            <dd>{product.sellerPincode || "-"}</dd>
            <dt>Listed</dt>
            <dd>{formatDate(product.createdAt)}</dd>
            <dt>Last updated</dt>
            <dd>{formatDate(product.updatedAt)}</dd>
          </dl>
        </div>
      </div>
    </>
  );
};

export default ProductDetail;
