/** Labelled form controls shared by the household forms: number inputs, selects, checkboxes and radio groups. */
import type { ChangeEvent } from "react";

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  decimal?: boolean;
  onChange: (raw: string) => void;
}

/** A labelled number input in a `.field` wrapper; reports the raw text so the caller can clamp it. */
export function NumberField({ id, label, value, min, max, decimal, onChange }: NumberFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode={decimal ? "decimal" : "numeric"}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

interface SelectFieldProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: readonly T[];
  text: (option: T) => string;
  onChange: (next: T) => void;
}

/** A labelled select in a `.field` wrapper that only ever reports one of its own options. */
export function SelectField<T extends string>(props: SelectFieldProps<T>) {
  const { id, label, value, options, text, onChange } = props;
  const choose = (e: ChangeEvent<HTMLSelectElement>) => {
    const next = options.find((option) => option === e.target.value);
    if (next !== undefined) onChange(next);
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={choose}>
        {options.map((option) => (
          <option key={option} value={option}>
            {text(option)}
          </option>
        ))}
      </select>
    </div>
  );
}

interface CheckChoiceProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A checkbox with its label wrapped around it. */
export function CheckChoice({ label, checked, onChange }: CheckChoiceProps) {
  return (
    <label className="choice">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

interface RadioFieldsetProps<T extends string> {
  legend: string;
  name: string;
  options: readonly T[];
  value: T;
  text: (option: T) => string;
  onSelect: (next: T) => void;
  className?: string;
}

/** A fieldset of radio buttons, one per option, with the current value checked. */
export function RadioFieldset<T extends string>(props: RadioFieldsetProps<T>) {
  const { legend, name, options, value, text, onSelect, className } = props;
  return (
    <fieldset className={className}>
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option} className="choice">
          <input
            type="radio"
            name={name}
            checked={value === option}
            onChange={() => onSelect(option)}
          />
          {text(option)}
        </label>
      ))}
    </fieldset>
  );
}
