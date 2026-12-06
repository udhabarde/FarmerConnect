import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import FormField from "../../components/FormField";
import Icon from "../../components/Icon";
import ProductImage from "../../components/ProductImage";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { addProductImages, createProduct, getProduct, updateProduct } from "../../services/api";

const UNITS = ["kg", "quintal", "tonne", "litre", "dozen", "piece", "bunch", "bag"];
const CATEGORY_SUGGESTIONS = ["Vegetables", "Fruits", "Grains", "Pulses", "Spices", "Dairy", "Flowers", "Other"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 3 * 1024 * 1024; // 3 MB, same limit as the backend
const MAX_IMAGES = 10; // a product can have at most 10 photos

const EMPTY_FORM = { name: "", category: "", productType: "", price: "", quantity: "", unit: "kg", description: "" };

// The photo's id is the last part of its URL: /api/v1/products/27/images/<imageId>
const imageIdOf = (url) => url.split("/").pop();

const validate = (form, hasImage) => {
  const errors = {};
  const name = form.name.trim();
  const category = form.category.trim();

  if (!name) errors.name = "Enter the product name.";
  else if (name.length > 120) errors.name = "Keep the name under 120 characters.";

  if (!category) errors.category = "Enter a category, for example Vegetables.";
  else if (category.length > 100) errors.category = "Keep the category under 100 characters.";

  if (form.productType.trim().length > 100) errors.productType = "Keep the type under 100 characters.";

  if (!/^\d+(\.\d{1,2})?$/.test(form.price) || Number(form.price) <= 0) {
    errors.price = "Enter a price above 0, with at most 2 decimals.";
  }
  if (!/^\d+(\.\d{1,3})?$/.test(form.quantity) || Number(form.quantity) <= 0) {
    errors.quantity = "Enter a quantity above 0, with at most 3 decimals.";
  }
  if (!form.unit) errors.unit = "Choose how the product is sold.";
  if (form.description.length > 2000) errors.description = "Keep the description under 2000 characters.";
  if (!hasImage) errors.images = "Add at least one photo of the product.";
  return errors;
};

// One form for both "Add a product" and "Edit product" (when the URL has an :id).
const ProductForm = () => {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const handleAuthError = useAuthErrorHandler();

  const [form, setForm] = useState(EMPTY_FORM);
  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(editing);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // Newly chosen photos: [{ file, url }] where url is a temporary preview.
  const [newImages, setNewImages] = useState([]);
  // When editing: replace every current photo with the new ones, instead of adding to them.
  const [replaceImages, setReplaceImages] = useState(false);

  useEffect(() => {
    if (!editing) return undefined;
    let cancelled = false;
    getProduct(id)
      .then((product) => {
        if (cancelled) return;
        setExisting(product);
        setForm({
          name: product.name,
          category: product.category,
          productType: product.productType && product.productType !== product.category ? product.productType : "",
          price: String(product.price),
          quantity: String(product.quantity),
          unit: product.unit,
          description: product.description || "",
        });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setError(err.status === 404 ? "This product was not found." : err.message || "Could not load the product.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editing, id, handleAuthError]);

  // Free the temporary preview URLs when the page closes.
  useEffect(() => {
    return () => {
      newImages.forEach((image) => URL.revokeObjectURL(image.url));
    };
    // Only on unmount: removed photos are released where they are removed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const existingImageIds = existing ? (existing.imageUrls || []).map(imageIdOf) : [];
  // Photos the product will have after saving, counted against the limit of 10.
  const keptCount = editing && !replaceImages ? existingImageIds.length : 0;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleImagesChange = (e) => {
    const files = Array.from(e.target.files);
    e.target.value = ""; // so choosing the same photo again still fires onChange
    if (files.length === 0) return;

    const accepted = [];
    let problem = "";
    files.forEach((file) => {
      if (!IMAGE_TYPES.includes(file.type)) problem = `${file.name}: use a JPEG, PNG or WebP photo.`;
      else if (file.size > MAX_IMAGE_SIZE) problem = `${file.name}: each photo must be 3 MB or smaller.`;
      else if (keptCount + newImages.length + accepted.length >= MAX_IMAGES) {
        problem = `A product can have at most ${MAX_IMAGES} photos.`;
      } else accepted.push({ file, url: URL.createObjectURL(file) });
    });

    setNewImages((prev) => [...prev, ...accepted]);
    setErrors((prev) => ({ ...prev, images: problem }));
  };

  const removeNewImage = (index) => {
    setNewImages((prev) => {
      URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
    setErrors((prev) => ({ ...prev, images: "" }));
  };

  const handleReplaceChange = (e) => {
    setReplaceImages(e.target.checked);
    setErrors((prev) => ({ ...prev, images: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Replacing all photos needs at least one new one; adding is optional.
    const hasImage = newImages.length > 0 || (editing && !replaceImages);
    const found = validate(form, hasImage);
    if (errors.images && !found.images) found.images = errors.images;
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      setError("Please fix the highlighted fields.");
      return;
    }

    const body = new FormData();
    body.append(
      "product",
      new Blob(
        [
          JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim(),
            category: form.category.trim(),
            productType: form.productType.trim(),
            price: Number(form.price),
            quantity: Number(form.quantity),
            unit: form.unit,
          }),
        ],
        { type: "application/json" },
      ),
    );
    // Creating, or replacing: the photos travel with the product. Adding more is a separate call below.
    const sendWithProduct = !editing || replaceImages;
    if (sendWithProduct) newImages.forEach((image) => body.append("images", image.file));

    setSaving(true);
    try {
      if (editing) await updateProduct(id, body);
      else await createProduct(body);
    } catch (err) {
      if (handleAuthError(err)) return;
      setError(err.message || "The product could not be saved.");
      setSaving(false);
      return;
    }

    if (editing && !replaceImages && newImages.length > 0) {
      try {
        await addProductImages(id, newImages.map((image) => image.file));
      } catch (err) {
        if (handleAuthError(err)) return;
        setError(`Your changes were saved, but the new photos could not be added: ${err.message || "please try again."}`);
        setSaving(false);
        return;
      }
    }

    navigate("/dashboard/products", { state: { message: editing ? "Product updated." : "Product added." } });
  };

  const unitOptions = form.unit && !UNITS.includes(form.unit) ? [form.unit, ...UNITS] : UNITS;
  const title = editing ? "Edit product" : "Add a product";

  if (loading) {
    return <p className="muted">Loading the product...</p>;
  }

  if (editing && !existing) {
    return (
      <>
        <div className="error">{error || "This product was not found."}</div>
        <Link to="/dashboard/products" className="btn btn-back">
          Back to my products
        </Link>
      </>
    );
  }

  const showExisting = editing && !replaceImages && existingImageIds.length > 0;

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>{title}</h1>
          <p>{editing ? "Change the details buyers see." : "Tell buyers what you are selling and at what price."}</p>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="product-form">
          <div className="panel">
            <FormField label="Product name" name="name" value={form.name} onChange={handleChange} error={errors.name} maxLength={120} placeholder="Desi tomatoes" />

            <div className="form-grid">
              <FormField label="Category" name="category" value={form.category} onChange={handleChange} error={errors.category} maxLength={100} list="category-suggestions" placeholder="Vegetables" />
              <FormField label="Type (optional)" name="productType" value={form.productType} onChange={handleChange} error={errors.productType} maxLength={100} placeholder="Organic" hint="Leave blank to use the category." />
            </div>
            <datalist id="category-suggestions">
              {CATEGORY_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>

            <div className="form-grid form-grid-3">
              <FormField label="Price (₹)" name="price" value={form.price} onChange={handleChange} error={errors.price} inputMode="decimal" placeholder="32" />
              <FormField label="Quantity" name="quantity" value={form.quantity} onChange={handleChange} error={errors.quantity} inputMode="decimal" placeholder="120" />
              <FormField label="Sold per" name="unit" error={errors.unit}>
                <select id="field-unit" name="unit" value={form.unit} onChange={handleChange} className="form-input">
                  {unitOptions.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Description (optional)" name="description" error={errors.description} hint="Variety, how it was grown, when it was harvested.">
              <textarea id="field-description" name="description" rows={4} maxLength={2000} value={form.description} onChange={handleChange} className="form-input" />
            </FormField>
          </div>

          <div className="panel">
            <div className="upload-preview">
              {newImages.length > 0 ? (
                <img src={newImages[0].url} alt="Selected product" className="product-img" />
              ) : showExisting ? (
                <ProductImage key={`${existing.productId}-${existing.updatedAt}`} productId={existing.productId} alt={existing.name} />
              ) : (
                <div className="image-placeholder">
                  <Icon name="image" size={36} />
                </div>
              )}
            </div>

            {(showExisting || newImages.length > 0) && (
              <div className="thumb-row">
                {showExisting &&
                  existingImageIds.map((imageId) => (
                    <span key={imageId} className="thumb thumb-static">
                      <ProductImage productId={existing.productId} imageId={imageId} alt={`${existing.name} photo`} />
                    </span>
                  ))}
                {newImages.map((image, index) => (
                  <span key={image.url} className="thumb thumb-static">
                    <img src={image.url} alt={`New photo ${index + 1}`} className="product-img" />
                    <button type="button" className="thumb-x" aria-label={`Remove new photo ${index + 1}`} onClick={() => removeNewImage(index)}>
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <FormField
              label={editing ? "Add more photos (optional)" : "Photos"}
              name="images"
              error={errors.images}
              hint={`JPEG, PNG or WebP, up to 3 MB each. Up to ${MAX_IMAGES} photos; the first one is the main photo.`}
            >
              <input id="field-images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="form-input form-file" onChange={handleImagesChange} />
            </FormField>

            {editing && (
              <label className="check-row">
                <input type="checkbox" checked={replaceImages} onChange={handleReplaceChange} />
                Replace all current photos with the new ones
              </label>
            )}
          </div>
        </div>

        <div className="button-row">
          <button type="submit" className="btn btn-accent" disabled={saving}>
            {saving ? "Saving..." : editing ? "Save changes" : "Add product"}
          </button>
          <Link to="/dashboard/products" className="btn btn-back">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
};

export default ProductForm;
