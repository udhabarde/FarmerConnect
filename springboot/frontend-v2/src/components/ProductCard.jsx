import { Link } from "react-router-dom";
import { formatDate, formatQuantity, formatRupees } from "../utils/format";
import ProductImage from "./ProductImage";

// Styled like a crate label: picture, name, the price stamped in a box, and what is left in stock.
const ProductCard = ({ product }) => (
  <article className="crate">
    <div className="crate-photo">
      <ProductImage key={`${product.productId}-${product.updatedAt}`} productId={product.productId} alt={product.name} />
    </div>
    <div className="crate-body">
      <p className="crate-category">
        {product.productType && product.productType !== product.category
          ? `${product.category} · ${product.productType}`
          : product.category}
      </p>
      <h3 className="crate-name">{product.name}</h3>
      <div className="crate-stamp">
        <span className="crate-price">{formatRupees(product.price)}</span>
        <span className="crate-unit">per {product.unit}</span>
      </div>
      <p className="crate-stock">
        {formatQuantity(product.quantity)} {product.unit} in stock
      </p>
      <div className="crate-foot">
        <span className="muted">Updated {formatDate(product.updatedAt)}</span>
        <Link to={`/dashboard/products/${product.productId}/edit`} className="btn btn-secondary btn-sm">
          Edit
        </Link>
      </div>
    </div>
  </article>
);

export default ProductCard;
