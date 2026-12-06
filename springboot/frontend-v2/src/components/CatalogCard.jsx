import { Link } from "react-router-dom";
import { formatQuantity, formatRupees } from "../utils/format";
import ProductImage from "./ProductImage";

// A product as a buyer sees it: picture, name, price, stock and where it is sold from.
const CatalogCard = ({ product }) => {
  const place = [product.sellerCity, product.sellerState].filter(Boolean).join(", ");
  const type = product.productType && product.productType !== product.category ? ` · ${product.productType}` : "";

  return (
    <article className="crate">
      <div className="crate-photo">
        <ProductImage key={`${product.productId}-${product.updatedAt}`} productId={product.productId} alt={product.name} />
      </div>
      <div className="crate-body">
        <p className="crate-category">
          {product.category}
          {type}
        </p>
        <h3 className="crate-name">{product.name}</h3>
        <div className="crate-stamp">
          <span className="crate-price">{formatRupees(product.price)}</span>
          <span className="crate-unit">per {product.unit}</span>
        </div>
        <p className="crate-stock">
          {Number(product.quantity) > 0 ? `${formatQuantity(product.quantity)} ${product.unit} in stock` : "Out of stock"}
        </p>
        <div className="crate-foot">
          <span className="muted">{place ? `From ${place}` : "Seller location not shown"}</span>
          <Link to={`/dashboard/browse/${product.productId}`} className="btn btn-secondary btn-sm">
            View
          </Link>
        </div>
      </div>
    </article>
  );
};

export default CatalogCard;
