import { useEffect, useId, useRef } from "react";
import {
  type Actuator,
  classKey,
  countryShort,
  dimensionsOf,
  fmtDim,
  fmtKg,
  madeInLabel,
  originLinks,
  encoderLabel,
  fmtNum,
  fmtRatio,
  fmtSpeed,
  fmtTorquePerDollar,
  fmtUsd,
  TORQUE_PER_DOLLAR_NOTE,
  torquePerDollar,
  safeHttpUrl,
  textOrDash,
  ynLong,
} from "./model";

type Props = {
  actuator: Actuator;
  onClose: () => void;
};

function sourceKind(type: string): string {
  if (type === "vendor") return "Vendor source";
  if (type === "reseller") return "Reseller source";
  return "";
}

function SourceField({ actuator }: { actuator: Actuator }) {
  const encoderUrl = safeHttpUrl(actuator.encoder_count_source);
  const ipUrl = safeHttpUrl(actuator.ip_rating_source);
  const kind = sourceKind(actuator.encoder_ip_source_type);
  const note = (actuator.encoder_ip_source_note || "").trim();
  const links = [encoderUrl, ipUrl && ipUrl !== encoderUrl ? ipUrl : null].filter((url): url is string => Boolean(url));
  return (
    <div className="detail-span">
      <dt>Encoder / IP source</dt>
      <dd>
        {links.length ? (
          links.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer noopener">
              Source
            </a>
          ))
        ) : (
          "—"
        )}
        {kind ? <span>{links.length ? " · " : ""}{kind}</span> : null}
        {note ? <span className="source-note">{note}</span> : null}
      </dd>
    </div>
  );
}

function GearSource({ actuator }: { actuator: Actuator }) {
  const url = safeHttpUrl(actuator.gear_type_source_url);
  const ratioUrl = safeHttpUrl(actuator.gear_ratio_source_url);
  const kind = sourceKind(actuator.gear_type_source_type);
  const note = (actuator.gear_type_source_note || "").trim();
  const supporting = (actuator.gear_type_supporting_sources || "")
    .split("\n")
    .map((item) => safeHttpUrl(item))
    .filter((item): item is string => Boolean(item) && item !== url);
  return (
    <div className="detail-span">
      <dt>Gear source</dt>
      <dd>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer noopener">
            Source
          </a>
        ) : (
          "—"
        )}
        {kind ? <span>{url ? " · " : ""}{kind}</span> : null}
        {note ? <span className="source-note">{note}</span> : null}
        {supporting.map((item) => (
          <a key={item} href={item} target="_blank" rel="noreferrer noopener">
            Supporting source
          </a>
        ))}
        {ratioUrl && ratioUrl !== url ? (
          <a href={ratioUrl} target="_blank" rel="noreferrer noopener">
            Ratio source
          </a>
        ) : null}
      </dd>
    </div>
  );
}

function DimensionsField({ actuator }: { actuator: Actuator }) {
  const dim = dimensionsOf(actuator);
  const shape = (dim?.shape_note || "").trim();
  const note = (dim?.note || "").trim();
  const url = dim ? safeHttpUrl(dim.source_url) : null;
  return (
    <div className="detail-span">
      <dt>Dimensions</dt>
      <dd>
        {`Ø ${fmtDim(dim?.diameter_mm)} × L ${fmtDim(dim?.length_mm)} mm`}
        {shape ? <span className="source-note">{shape}</span> : null}
        {note ? <span className="source-note">{note}</span> : null}
        {url ? (
          <a href={url} target="_blank" rel="noreferrer noopener">
            dimension source
          </a>
        ) : null}
      </dd>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function Detail({ actuator, onClose }: Props) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const product = safeHttpUrl(actuator.product_url);
  const datasheet = safeHttpUrl(actuator.datasheet_url);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, [actuator.vendor, actuator.model]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <button type="button" className="detail-scrim" aria-label="Close details" onClick={onClose} />
      <aside className="detail" role="dialog" aria-labelledby={titleId} data-testid="detail">
        <div className="detail-top">
          <div>
            {classKey(actuator) === "border" && <span className="tag-border">40–50:1</span>}
          </div>
          <button ref={closeRef} type="button" className="btn secondary" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="detail-vendor">{actuator.vendor}</p>
        <h2 id={titleId}>{actuator.model}</h2>
        <p className="detail-country">{textOrDash(actuator.vendor_country)}</p>
        {classKey(actuator) === "border" && (
          <p className="callout">
            Gear ratio is above 40:1 and at most 50:1. It is listed as a borderline case. Harmonic actuators use their own class.
          </p>
        )}
        <div className="detail-links">
          {product ? (
            <a href={product} target="_blank" rel="noreferrer noopener">
              Product page
            </a>
          ) : (
            <span className="muted">No product link</span>
          )}
          {datasheet ? (
            <a href={datasheet} target="_blank" rel="noreferrer noopener">
              Datasheet
            </a>
          ) : (
            <span className="muted">No datasheet link</span>
          )}
        </div>

        <h3>Mechanical</h3>
        <dl className="detail-grid">
          <Field label="Type" value={textOrDash(actuator.gear_type)} />
          <Field label="Gear basis" value={textOrDash(actuator.gear_type_basis)} />
          {actuator.gear_stages ? <Field label="Gear stages" value={actuator.gear_stages} /> : null}
          {actuator.gear_type_detail ? (
            <div className="detail-span">
              <dt>Gear detail</dt>
              <dd>{actuator.gear_type_detail}</dd>
            </div>
          ) : null}
          {actuator.gear_type_source_url || actuator.gear_type_source_type || actuator.gear_ratio_source_url ? (
            <GearSource actuator={actuator} />
          ) : null}
          <Field label="Ratio" value={fmtRatio(actuator.gear_ratio)} />
          <Field label="Class" value={actuator.qdd_class} />
          <Field label="Mass" value={`${fmtKg(actuator.mass_g)} kg (${fmtNum(actuator.mass_g, 1)} g)`} />
          <DimensionsField actuator={actuator} />
          <Field label="Hollow shaft" value={ynLong(actuator.hollow_shaft, "Yes", "No")} />
          <Field label="HQ" value={countryShort(actuator.hq_country)} />
          <div>
            <dt>HQ source</dt>
            <dd>
              {safeHttpUrl(actuator.hq_source) ? (
                <a href={safeHttpUrl(actuator.hq_source) ?? undefined} target="_blank" rel="noreferrer noopener">
                  Source
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <Field label="Made in" value={madeInLabel(actuator)} />
          <div className="detail-span">
            <dt>Made in source</dt>
            <dd>
              {originLinks(actuator.made_in_source).flatMap((raw) => {
                const url = safeHttpUrl(raw);
                return url ? (
                  <a key={url} href={url} target="_blank" rel="noreferrer noopener">
                    Source
                  </a>
                ) : [];
              })}
              {originLinks(actuator.made_in_source).length === 0 ? "—" : null}
              {actuator.made_in_basis ? <span className="source-note">{actuator.made_in_basis}</span> : null}
            </dd>
          </div>
        </dl>

        <h3>Torque and speed</h3>
        <dl className="detail-grid">
          <Field label="Peak torque" value={`${fmtNum(actuator.peak_torque_Nm)} N·m`} />
          <Field label="Rated torque" value={actuator.rated_torque_Nm == null ? "—" : `${fmtNum(actuator.rated_torque_Nm)} N·m`} />
          <Field label="Torque density" value={actuator.torque_density_Nm_per_kg == null ? "—" : `${fmtNum(actuator.torque_density_Nm_per_kg)} N·m/kg`} />
          <Field label="Rated speed (rpm, output)" value={fmtSpeed(actuator.rated_speed_rpm)} />
          <Field label="Max speed (rpm, output)" value={fmtSpeed(actuator.max_speed_rpm)} />
          <Field label="Voltage" value={textOrDash(actuator.voltage_V)} />
          <Field label="Rated current" value={textOrDash(actuator.rated_current_A)} />
          <Field label="Peak current" value={textOrDash(actuator.peak_current_A)} />
          <Field label="Current basis" value={textOrDash(actuator.current_basis)} />
        </dl>

        <h3>Electronics</h3>
        <dl className="detail-grid">
          <Field label="Encoders" value={encoderLabel(actuator)} />
          <Field label="Encoder detail" value={textOrDash(actuator.encoder_detail || actuator.encoder)} />
          {actuator.encoder_variants ? <Field label="Encoder variants" value={actuator.encoder_variants} /> : null}
          <SourceField actuator={actuator} />
          <Field label="IP rating" value={textOrDash(actuator.ip_rating)} />
          {actuator.ip_note ? (
            <div className="detail-span">
              <dt>IP note</dt>
              <dd>{actuator.ip_note}</dd>
            </div>
          ) : null}
          <Field label="Comms" value={textOrDash(actuator.comms)} />
          <Field label="Driver" value={ynLong(actuator.driver_integrated, "Integrated", "Not integrated")} />
        </dl>

        <h3>Commercial</h3>
        <dl className="detail-grid">
          <Field label="Approx. price" value={fmtUsd(actuator.approx_price_USD)} />
          <Field label="N·m/$" value={fmtTorquePerDollar(torquePerDollar(actuator))} />
          <div className="fine detail-span">{TORQUE_PER_DOLLAR_NOTE}</div>
          <Field label="Price source" value={textOrDash(actuator.price_source)} />
          <Field label="Typical use" value={textOrDash(actuator.typical_use)} />
          <Field label="Robots" value={textOrDash(actuator.notable_robots_using_it)} />
        </dl>
        <p className="fine">Typical use is a heuristic from the torque class, not a vendor claim.</p>

        <h3>Provenance</h3>
        <p>{actuator.spec_source}</p>
        <p className="fine">Last verified {actuator.last_verified}.</p>
        <h3>Notes</h3>
        <p className="notes">{actuator.notes.trim() || "No notes on this row."}</p>
      </aside>
    </>
  );
}
