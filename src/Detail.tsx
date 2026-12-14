import { useEffect, useId, useRef } from "react";
import {
  type Actuator,
  classKey,
  fmtKg,
  encoderCount,
  fmtNum,
  fmtRatio,
  fmtSpeed,
  fmtUsd,
  safeHttpUrl,
  specKind,
  textOrDash,
  ynLong,
} from "./model";

type Props = {
  actuator: Actuator;
  onClose: () => void;
};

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
  const kind = specKind(actuator);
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
            {kind === "vendor" ? (
              <span className="badge badge-vendor" title={actuator.spec_source}>
                Vendor
              </span>
            ) : (
              <span className="badge badge-reseller" title={actuator.spec_source}>
                Reseller
                <span className="badge-sub">unverified</span>
              </span>
            )}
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
            Gear ratio is above 40:1 and at most 50:1. It is listed as a borderline case. Ratios above 50:1 are excluded.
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
          <Field label="Gear" value={textOrDash(actuator.gear_type)} />
          <Field label="Gear basis" value={textOrDash(actuator.gear_type_basis)} />
          <Field label="Ratio" value={fmtRatio(actuator.gear_ratio)} />
          <Field label="Class" value={actuator.qdd_class} />
          <Field label="Mass" value={`${fmtKg(actuator.mass_g)} kg (${fmtNum(actuator.mass_g, 1)} g)`} />
          <Field label="Outer diameter" value={actuator.outer_diameter_mm == null ? "—" : `${fmtNum(actuator.outer_diameter_mm, 1)} mm`} />
          <Field label="Length" value={actuator.length_mm == null ? "—" : `${fmtNum(actuator.length_mm, 1)} mm`} />
          <Field label="Hollow shaft" value={ynLong(actuator.hollow_shaft, "Yes", "No")} />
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
          <Field
            label="Encoders"
            value={encoderCount(actuator) === "unknown" ? "—" : String(encoderCount(actuator))}
          />
          <Field label="Encoder detail" value={textOrDash(actuator.encoder)} />
          <div>
            <dt>Encoder count source</dt>
            <dd>
              {actuator.encoder_count_source ? (
                <a href={actuator.encoder_count_source} target="_blank" rel="noreferrer noopener">
                  Vendor document
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <Field label="IP rating" value={textOrDash(actuator.ip_rating)} />
          <div>
            <dt>IP rating source</dt>
            <dd>
              {actuator.ip_rating_source ? (
                <a href={actuator.ip_rating_source} target="_blank" rel="noreferrer noopener">
                  Vendor document
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <Field label="Comms" value={textOrDash(actuator.comms)} />
          <Field label="Driver" value={ynLong(actuator.driver_integrated, "Integrated", "Not integrated")} />
        </dl>

        <h3>Commercial</h3>
        <dl className="detail-grid">
          <Field label="Approx. price" value={fmtUsd(actuator.approx_price_USD)} />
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
