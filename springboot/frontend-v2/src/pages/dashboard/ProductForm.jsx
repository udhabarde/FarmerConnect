import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import FormField from "../../components/FormField";
import Icon from "../../components/Icon";
import ProductImage from "../../components/ProductImage";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { createProduct, getProduct, updateProduct } from "../../services/api";

const UNITS = ["kg", "quintal", "tonne", "litre", "dozen", "piece", "bunch", "bag"];
const CATEGORY_SUGGESTIONS = ["Vegetables", "Fruits", "Grains", "Pulses", "Spices", "Dairy", "Flowers", "Other"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 3 * 1024 * 1024; // 3 MB, same limit as the backend

const EMPTY_FORM = { name: "", category: "", price: "", quantity: "", unit: "kg", description: "" };

const validate = (form, hasImage) => {
  const errors = {};
  const name = form.name.trim();
  const category = form.category.trim();

  if (!name) errors.name = "Enter the product name.";
  else if (name.length > 120) errors.name = "Keep the name under 120 characters.";

  if (!category) errors.category = "Enter a category, for example Vegetables.";
  else if (category.length > 100) errors.category = "Keep the category under 100 characters.";

  if (!/^\d+(\.\d{1,2})?$/.test(form.price) || Number(form.price) <= 0) {
    errors.price = "Enter a price above 0, with at most 2 decimals.";
  }
  if (!/^\d+(\.\d{1,3})?$/.test(form.quantity) || Number(form.quantity) <= 0) {
    errors.quantity = "Enter a quantity above 0, with at most 3 decimals.";
  }
  if (!form.unit) errors.unit = "Choose how the product is sold.";
  if (form.description.length > 2000) errors.description = "Keep the description under 2000 characters.";
  if (!hasImage) errors.image = "Add a photo of the product.";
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
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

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

  // Free the temporary preview URL when it is replaced or the page closes.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImage(null);
    setPreviewUrl(null);
    if (!IMAGE_TYPES.includes(file.type)) {
      setErrors((prev) => ({ ...prev, image: "Use a JPEG, PNG or WebP photo." }));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setErrors((prev) => ({ ...prev, image: "The photo must be 3 MB or smaller." }));
      return;
    }
    setErrors((prev) => ({ ...prev, image: "" }));
    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const found = validate(form, Boolean(image) || editing);
    if (errors.image && !image) found.image = errors.image;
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
            price: Number(form.price),
            quantity: Number(form.quantity),
            unit: form.unit,
          }),
        ],
        { type: "application/json" },
      ),
    );
    if (image) body.append("image", image);

    setSaving(true);
    try {
      if (editing) await updateProduct(id, body);
      else await createProduct(body);
      navigate("/dashboard/products", { state: { message: editing ? "Product updated." : "Product added." } });
    } catch (err) {
      if (handleAuthError(err)) return;
      setError(err.message || "The product could not be saved.");
      setSaving(false);
    }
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

            <FormField label="Category" name="category" value={form.category} onChange={handleChange} error={errors.category} maxLength={100} list="category-suggestions" placeholder="Vegetables" />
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
              {previewUrl ? (
                <img src={previewUrl} alt="Selected product" className="product-img" />
              ) : existing ? (
                <ProductImage key={`${existing.productId}-${existing.updatedAt}`} productId={existing.productId} alt={existing.name} />
              ) : (
                <div className="image-placeholder">
                  <Icon name="image" size={36} />
                </div>
              )}
            </div>
            <FormField
              label={editing ? "Replace photo (optional)" : "Photo"}
              name="image"
              error={errors.image}
              hint="JPEG, PNG or WebP, up to 3 MB."
            >
              <input id="field-image" type="file" accept="image/jpeg,image/png,image/webp" className="form-input form-file" onChange={handleImageChange} />
            </FormField>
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
