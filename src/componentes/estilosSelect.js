// O react-select não usa as classes do Bootstrap, então os estilos apontam
// para as variáveis CSS do tema (--bs-*). Assim ele troca junto com o
// data-bs-theme, sem precisar re-renderizar.
export const estilosSelect = {
  control: (base, state) => ({
    ...base,
    backgroundColor: "var(--bs-body-bg)",
    borderColor: state.isFocused ? "#86b7fe" : "var(--bs-border-color)",
    boxShadow: state.isFocused ? "0 0 0 0.25rem rgba(13, 110, 253, 0.25)" : "none",
    "&:hover": { borderColor: state.isFocused ? "#86b7fe" : "var(--bs-border-color)" },
  }),
  menu: (base) => ({
    ...base,
    backgroundColor: "var(--bs-body-bg)",
    border: "1px solid var(--bs-border-color)",
    zIndex: 5,
  }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isSelected
      ? "var(--bs-primary)"
      : state.isFocused
        ? "var(--bs-tertiary-bg)"
        : "transparent",
    color: state.isSelected ? "#fff" : "var(--bs-body-color)",
    ":active": { backgroundColor: "var(--bs-secondary-bg)" },
  }),
  singleValue: (base) => ({ ...base, color: "var(--bs-body-color)" }),
  groupHeading: (base) => ({ ...base, color: "var(--bs-secondary-color)" }),
  input: (base) => ({ ...base, color: "var(--bs-body-color)" }),
  placeholder: (base) => ({ ...base, color: "var(--bs-secondary-color)" }),
  noOptionsMessage: (base) => ({ ...base, color: "var(--bs-secondary-color)" }),
  indicatorSeparator: (base) => ({ ...base, backgroundColor: "var(--bs-border-color)" }),
  dropdownIndicator: (base) => ({ ...base, color: "var(--bs-secondary-color)" }),
  clearIndicator: (base) => ({ ...base, color: "var(--bs-secondary-color)" }),
};
