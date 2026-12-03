// Label + input + hint + error message. Pass children (select, file input, ...) to replace the
// default text input; give those the id `field-${name}` so the label points at them.
const FormField = ({ label, name, error, hint, children, ...inputProps }) => {
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      {children ?? (
        <input
          id={id}
          name={name}
          className={`form-input${error ? " has-error" : ""}`}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          {...inputProps}
        />
      )}
      {hint && !error && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {error && (
        <div className="field-error" id={`${id}-error`} role="alert">
          {error}
        </div>
      )}
    </div>
  );
};

export default FormField;
