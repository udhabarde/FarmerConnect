import { useEffect, useMemo, useState } from "react";
import FormField from "./FormField";

// State -> City / district -> Pincode dropdowns. Each list depends on the one before it, so only pincodes that
// belong to the chosen district can be picked. onChange receives the fields that changed, for example
// { state: "Kerala", city: "", pincode: "" }.
const LocationFields = ({ values, errors, onChange }) => {
  const [locations, setLocations] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Loaded on demand, so the 190 KB list is not part of the main bundle.
    import("../data/india-locations.json")
      .then((module) => {
        if (!cancelled) setLocations(module.default);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // The data file is already sorted A to Z.
  const states = useMemo(() => (locations ? Object.keys(locations) : []), [locations]);
  const cities = useMemo(
    () => (locations && locations[values.state] ? Object.keys(locations[values.state]) : []),
    [locations, values.state],
  );
  const pincodes = locations?.[values.state]?.[values.city] ?? [];

  const handleState = (e) => onChange({ state: e.target.value, city: "", pincode: "" });

  const handleCity = (e) => {
    const city = e.target.value;
    const list = locations?.[values.state]?.[city] ?? [];
    // A district with a single pincode needs no choosing.
    onChange({ city, pincode: list.length === 1 ? list[0] : "" });
  };

  const handlePincode = (e) => onChange({ pincode: e.target.value });

  if (loadFailed) {
    return <div className="error">The list of states could not be loaded. Reload the page and try again.</div>;
  }

  const selectClass = (error) => `form-input${error ? " has-error" : ""}`;

  return (
    <div className="form-grid">
      <FormField label="State" name="state" error={errors.state}>
        <select
          id="field-state"
          name="state"
          className={selectClass(errors.state)}
          value={values.state}
          onChange={handleState}
          disabled={!locations}
        >
          <option value="">{locations ? "Select state" : "Loading..."}</option>
          {states.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="City / district" name="city" error={errors.city}>
        <select
          id="field-city"
          name="city"
          className={selectClass(errors.city)}
          value={values.city}
          onChange={handleCity}
          disabled={!values.state}
        >
          <option value="">{values.state ? "Select city / district" : "Choose a state first"}</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="Pincode"
        name="pincode"
        error={errors.pincode}
        hint={values.city && pincodes.length > 1 ? "Tip: type the first digits to jump to a pincode." : undefined}
      >
        <select
          id="field-pincode"
          name="pincode"
          className={selectClass(errors.pincode)}
          value={values.pincode}
          onChange={handlePincode}
          disabled={!values.city}
        >
          <option value="">{values.city ? "Select pincode" : "Choose a city first"}</option>
          {pincodes.map((pincode) => (
            <option key={pincode} value={pincode}>
              {pincode}
            </option>
          ))}
        </select>
      </FormField>
    </div>
  );
};

export default LocationFields;
