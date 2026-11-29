/** The labelled "which area" select used by the landing page, quick setup and household form. */
import { LOCALITIES } from "@/core/localities";
import { SelectField } from "./FormFields";

const LOCALITY_IDS = LOCALITIES.map((l) => l.id);
const LOCALITY_NAMES = new Map(LOCALITIES.map((l) => [l.id, l.name]));

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (locality: string) => void;
}

/** A select listing every supported locality by name. */
export function LocalitySelect({ id, label, value, onChange }: Props) {
  return (
    <SelectField
      id={id}
      label={label}
      value={value}
      options={LOCALITY_IDS}
      text={(locality) => LOCALITY_NAMES.get(locality) ?? locality}
      onChange={onChange}
    />
  );
}
