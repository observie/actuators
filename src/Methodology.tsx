type Props = {
  updated: string;
};

export function Methodology({ updated }: Props) {
  return (
    <section id="methodology" className="prose" aria-labelledby="method-title">
      <h2 id="method-title">Methodology and caveats</h2>
      <p>
        Last updated {updated}. This is a reading of public product pages, manuals, and reseller listings. It is not a
        dynamometer test, and two catalogs can quote the same actuator differently.
      </p>
      <h3>Torque</h3>
      <p>
        <code>peak_torque_Nm</code> is each vendor’s own peak figure. Definitions are not aligned. Some vendors quote
        locked-rotor torque as peak, and rated torque depends on heatsink size and speed. A row’s notes say when the
        source used a locked-rotor figure. Do not treat two peak numbers as the same measurement.
      </p>
      <h3>Current</h3>
      <p>
        <code>rated_current_A</code> and <code>peak_current_A</code> mix phase current and DC-bus current.{" "}
        <code>current_basis</code> records which one a source stated. Blank means the source did not say.
      </p>
      <h3>Price</h3>
      <p>
        <code>approx_price_USD</code> is a list price or a reseller price on the verification date. It excludes tax and
        shipping and is not a quote. Blank means no public price was found. A max-price filter hides those rows.
      </p>
      <h3>What counts as quasi-direct-drive here</h3>
      <p>
        Gear ratio is greater than 1:1 and at most 50:1. Ratios above 50:1 are excluded, including harmonic drives.
        Ratios from 40:1 to 50:1 are included and marked borderline. The class column is QDD (≤12:1), low-ratio
        (13–40:1), or borderline (&gt;40:1). Direct-drive frameless motors are out of scope. Blank gear type means the
        source did not state planetary, cycloidal, or another type.
      </p>
      <h3>Spec source</h3>
      <p>
        A Vendor badge means the figures were read from the vendor’s own page, manual, or README. A Reseller badge
        means the figures come from a reseller listing (a public catalog dated 2026-12-07) and were not checked against
        a vendor datasheet for that row. A few reseller rows were spot-checked; the badge stays Reseller unless the
        row’s <code>spec_source</code> says vendor. The full source string is on the badge tooltip and in the detail
        view.
      </p>
      <h3>Names</h3>
      <p>
        RobStride is the English brand of Beijing Lingzu (灵足时代); they are one vendor. Some listings say “Mars Cube”
        for CubeMars.
      </p>
      <h3>Left out on purpose</h3>
      <ul>
        <li>Ratios above 50:1, including some CubeMars and ENCOS harmonic modules.</li>
        <li>Actuators that are not sold separately, or whose published specs were unconfirmed.</li>
        <li>DIY and research designs. The commercial qdd100 is listed; the earlier research actuator it descends from is not.</li>
        <li>Apparent rebadges of models already in the table.</li>
        <li>Rows whose reseller figures were internally inconsistent.</li>
        <li>Hobby servos and industrial harmonic or spur-gear servos that are not quasi-direct-drive.</li>
      </ul>
      <p>
        <code>notable_robots_using_it</code> is filled only where a source names a robot. The legged-range chart window
        (0.2–1.5 kg and 5–150 N·m) is a viewing crop for the dense quadruped and small-humanoid cluster, not a claim
        that models outside it are unsuitable for legs. Large hip modules stay visible on the full range.
      </p>
      <p>
        Filters, sorting, the chart, and the CSV download run in the browser. The CSV is the full catalog, including
        rows hidden by filters, generated from the same file as the table.
      </p>
    </section>
  );
}
