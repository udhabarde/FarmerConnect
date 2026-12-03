import { useEffect, useState } from "react";
import { getProductImage } from "../services/api";
import Icon from "./Icon";

// The image endpoint needs the login token, so the picture is fetched as a Blob and shown from an object URL.
// Give the component a new `key` (for example the product's updatedAt) to make it reload after an edit.
const ProductImage = ({ productId, alt }) => {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    getProductImage(productId)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        // Keep the placeholder; a missing picture should not break the page.
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [productId]);

  if (!src) {
    return (
      <div className="image-placeholder" role="img" aria-label={alt}>
        <Icon name="image" size={32} />
      </div>
    );
  }
  return <img src={src} alt={alt} className="product-img" />;
};

export default ProductImage;
