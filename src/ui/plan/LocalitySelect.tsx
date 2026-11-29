/** The labelled "which area" select used by the landing page, quick setup and household form. */
import { LOCALITIES } from "@/core/localities";
import { SelectField } from "./FormFields";

const LOCALITY_IDS = LOCALITIES.map((l) => l.id);
/** Display names by id; built from the same list as the options, so every option has one. */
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
      text={(locality) => String(LOCALITY_NAMES.get(locality))}
      onChange={onChange}
    />
  );
}
