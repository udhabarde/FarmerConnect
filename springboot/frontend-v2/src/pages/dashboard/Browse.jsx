import { useEffect, useState } from "react";
import CatalogCard from "../../components/CatalogCard";
import Icon from "../../components/Icon";
import { useAuthErrorHandler } from "../../hooks/useAuthErrorHandler";
import { getCatalogFilters, searchCatalog } from "../../services/api";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "updatedAt:desc", label: "Newest first" },
  { value: "price:asc", label: "Price: low to high" },
  { value: "price:desc", label: "Price: high to low" },
  { value: "name:asc", label: "Name: A to Z" },
];

const EMPTY_FILTERS = {
  search: "",
  category: "",
  type: "",
  city: "",
  state: "",
  pincode: "",
  minPrice: "",
  maxPrice: "",
  inStock: false,
  nearMe: false,
  sort: "updatedAt:desc",
};

const priceProblem = (filters) => {
  const min = filters.minPrice === "" ? null : Number(filters.minPrice);
  const max = filters.maxPrice === "" ? null : Number(filters.maxPrice);
  if ((min !== null && (Number.isNaN(min) || min < 0)) || (max !== null && (Number.isNaN(max) || max < 0))) {
    return "Prices must be numbers of 0 or more.";
  }
  if (min !== null && max !== null && min > max) return "The lowest price cannot be above the highest price.";
  return "";
};

// Every farmer's products, with search, filters and paging. Buyers only.
const Browse = () => {
  const handleAuthError = useAuthErrorHandler();
  // `draft` is what the boxes show; `applied` is what the list was last searched with.
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [options, setOptions] = useState({ categories: [], productTypes: [], cities: [], states: [] });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCatalogFilters()
      .then((data) => {
        if (!cancelled) setOptions(data);
      })
      .catch(() => {
        // The drop-downs stay empty; searching by name still works.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const [sortBy, sortDirection] = applied.sort.split(":");
    searchCatalog({
      search: applied.search.trim(),
      category: applied.category,
      type: applied.type,
      city: applied.city,
      state: applied.state,
      pincode: applied.pincode.trim(),
      minPrice: applied.minPrice,
      maxPrice: applied.maxPrice,
      inStock: applied.inStock,
      nearMe: applied.nearMe,
      page,
      size: PAGE_SIZE,
      sortBy,
      sortDirection,
    })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setError("");
      })
      .catch((err) => {
        if (cancelled || handleAuthError(err)) return;
        setResult(null);
        setError(err.message || "Could not load the products.");
      });
    return () => {
      cancelled = true;
    };
  }, [applied, page, handleAuthError]);

  const apply = (next) => {
    const problem = priceProblem(next);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setResult(null);
    setPage(0);
    setApplied(next);
  };

  const handleText = (e) => setDraft((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // Drop-downs and tick boxes search straight away; typed boxes wait for the Search button.
  const handleInstant = (e) => {
    const { name, value, type, checked } = e.target;
    const next = { ...draft, [name]: type === "checkbox" ? checked : value };
    setDraft(next);
    apply(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    apply(draft);
  };

  const handleClear = () => {
    setDraft(EMPTY_FILTERS);
    apply(EMPTY_FILTERS);
  };

  const goToPage = (next) => {
    setResult(null);
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const select = (name, label, allLabel, values) => (
    <select name={name} className="form-input" aria-label={label} value={draft[name]} onChange={handleInstant}>
      <option value="">{allLabel}</option>
      {values.map((value) => (
        <option key={value} value={value}>
          {value}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <div className="dash-head">
        <div>
          <h1>Browse products</h1>
          <p>Fresh from farmers. Search by name, or narrow it down with the filters.</p>
        </div>
      </div>

      <form className="panel" onSubmit={handleSubmit}>
        <div className="toolbar">
          <input
            type="search"
            name="search"
            className="form-input"
            placeholder="Search by name or description"
            aria-label="Search products"
            value={draft.search}
            onChange={handleText}
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </div>

        <div className="filters">
          {select("category", "Category", "All categories", options.categories)}
          {select("type", "Type", "All types", options.productTypes)}
          {select("state", "State", "All states", options.states)}
          {select("city", "City", "All cities", options.cities)}
          <input type="text" name="pincode" className="form-input" placeholder="Pincode" aria-label="Pincode" inputMode="numeric" maxLength={6} value={draft.pincode} onChange={handleText} />
          <input type="text" name="minPrice" className="form-input" placeholder="Lowest price (₹)" aria-label="Lowest price" inputMode="decimal" value={draft.minPrice} onChange={handleText} />
          <input type="text" name="maxPrice" className="form-input" placeholder="Highest price (₹)" aria-label="Highest price" inputMode="decimal" value={draft.maxPrice} onChange={handleText} />
          <select name="sort" className="form-input" aria-label="Sort by" value={draft.sort} onChange={handleInstant}>
            {SORTS.map((sort) => (
              <option key={sort.value} value={sort.value}>
                {sort.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-foot">
          <label className="check-row">
            <input type="checkbox" name="inStock" checked={draft.inStock} onChange={handleInstant} />
            Only products in stock
          </label>
          <label className="check-row">
            <input type="checkbox" name="nearMe" checked={draft.nearMe} onChange={handleInstant} />
            Near me (sellers in my city)
          </label>
          <button type="button" className="btn btn-back btn-sm" onClick={handleClear}>
            Clear filters
          </button>
        </div>
      </form>

      {error && <div className="error">{error}</div>}
      {!result && !error && <p className="muted">Loading products...</p>}

      {result && result.products.length === 0 && (
        <div className="empty">
          <Icon name="box" size={36} />
          <h2>No products found</h2>
          <p>Try a different search or clear some filters.</p>
        </div>
      )}

      {result && result.products.length > 0 && (
        <>
          <p className="muted">
            {result.totalElements} {result.totalElements === 1 ? "product" : "products"} found
          </p>
          <div className="product-grid">
            {result.products.map((product) => (
              <CatalogCard key={product.productId} product={product} />
            ))}
          </div>

          {result.totalPages > 1 && (
            <div className="pager">
              <button type="button" className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => goToPage(page - 1)}>
                Previous
              </button>
              <span className="muted">
                Page {result.page + 1} of {result.totalPages}
              </span>
              <button type="button" className="btn btn-secondary btn-sm" disabled={!result.hasNext} onClick={() => goToPage(page + 1)}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
};

export default Browse;
