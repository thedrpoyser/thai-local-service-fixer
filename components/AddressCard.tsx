"use client";

import { blankAddress, formatThaiAddress, mapsUrl } from "@/lib/address";
import type { ThaiAddress } from "@/lib/types";

const FIELDS: { key: keyof ThaiAddress; label: string; thai?: boolean }[] = [
  { key: "nameTh", label: "Place name", thai: true },
  { key: "number", label: "Number" },
  { key: "moo", label: "Moo / หมู่" },
  { key: "soi", label: "Soi / ซอย", thai: true },
  { key: "road", label: "Road / ถนน", thai: true },
  { key: "tambon", label: "Tambon / ตำบล", thai: true },
  { key: "amphoe", label: "Amphoe / อำเภอ", thai: true },
  { key: "province", label: "Province", thai: true },
  { key: "postcode", label: "Postcode" },
];

export function AddressCard({
  mode,
  draft,
  copied,
  onChange,
  onCopy,
}: {
  mode: "place" | "your-address";
  draft: ThaiAddress;
  copied: boolean;
  onChange: (next: ThaiAddress) => void;
  onCopy: () => void;
}) {
  const block = formatThaiAddress(draft);
  return (
    <section className="address-card">
      <div className="address-head">
        <div>
          <p className="kicker">Thai address card</p>
          <h3>{mode === "place" ? "Where you are going" : "The address to write on the form"}</h3>
        </div>
        <div className="row-actions">
          <button type="button" className="ghost" onClick={onCopy}>
            {copied ? "Copied" : "Copy Thai address"}
          </button>
          <a className="ghost" href={mapsUrl(draft)} target="_blank" rel="noreferrer" referrerPolicy="no-referrer">
            Open in Maps
          </a>
        </div>
      </div>
      <p className="quiet">
        {mode === "place"
          ? "Thai addresses run from the building out to the province. Edit a line if the desk gave you a sharper one."
          : "TM.47 and most shop forms want the address down to the tambon. Fill your place and copy the block."}
      </p>
      <div className="address-grid">
        {FIELDS.map((field) => (
          <label key={field.key} className={field.key === "nameTh" ? "wide" : undefined}>
            <span>{field.label}</span>
            <input
              value={draft[field.key]}
              lang={field.thai ? "th" : undefined}
              className={field.thai ? "thai" : undefined}
              onChange={(event) => onChange({ ...draft, [field.key]: event.target.value })}
            />
          </label>
        ))}
      </div>
      <pre className="thai address-preview" lang="th">
        {block || "The address will appear here."}
      </pre>
      {draft.nameEn ? <p className="quiet">{draft.nameEn}</p> : null}
    </section>
  );
}

export function addressFromProvider(address: ThaiAddress | null, mode: "place" | "your-address"): ThaiAddress {
  if (address) return { ...address };
  return blankAddress(mode === "your-address" ? { nameTh: "ที่อยู่ของคุณ", nameEn: "Your Chiang Mai address" } : undefined);
}
