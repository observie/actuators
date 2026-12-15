import { TORQUE_PER_DOLLAR_NOTE } from "./model";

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
      <p>{TORQUE_PER_DOLLAR_NOTE}</p>
      <h3>Scope</h3>
      <p>
        The catalog lists commercially available robot joint actuators of any stated type: quasi-direct-drive and
        planetary, cycloidal, harmonic, and others. Type is the gear the source names. A blank type means the source
        did not say. Ratio class is separate from type. QDD means a ratio of 12:1 or less, low-ratio means 13:1 to
        40:1, and borderline means above 40:1. Harmonic actuators are classed as Harmonic (not QDD), not by that ratio
        band.
      </p>
      <h3>Country of origin</h3>
      <p>
        HQ comes from company sites and registries. Made in is filled only where a vendor, its factory information, or a
        reseller states origin for that product. Alibaba “place of origin” listings were not used, because they
        contradicted each other. Otherwise the cell is Unknown.
      </p>
      <h3>Spec source</h3>
      <p>
        The provenance line in the detail view records where the figures were read. A vendor source is the vendor’s
        own page, manual, or README. A reseller source is a reseller listing that was not checked against a vendor
        datasheet for that row. The full source string is in the detail view.
      </p>
      <h3>Names</h3>
      <p>
        RobStride is the English brand of Beijing Lingzu (灵足时代); they are one vendor. Some listings say “Mars Cube”
        for CubeMars.
      </p>
      <h3>Left out on purpose</h3>
      <ul>
        <li>Actuators that are not sold separately, or whose published specs were unconfirmed.</li>
        <li>DIY and research designs. The commercial qdd100 is listed; the earlier research actuator it descends from is not.</li>
        <li>Apparent rebadges of models already in the table.</li>
        <li>Rows whose reseller figures were internally inconsistent.</li>
        <li>Hobby servos that are not sold as robot joint actuators.</li>
      </ul>
      <p>
        <code>notable_robots_using_it</code> is filled only where a source names a robot. It is not a claim that other
        models are unsuitable for legs.
      </p>
      <h3>How to read the table</h3>
      <p>
        The table uses a short vendor name, the gear ratio to one decimal (such as 12.7:1), rated and max speed, and a
        nominal voltage. The detail view keeps the full vendor name, the full-precision ratio, both speed strings, the
        full voltage, and the full comms note. Ratios from 40:1 to 50:1 stay in the catalog and are called out in the
        detail view. Harmonic actuators keep the class Harmonic (not QDD), including ratios above 50:1. Speeds are
        output-side rpm. A dash means that speed was not stated.
      </p>
      <p>
        The Encoders column is 1 for a single encoder and 2 for dual (motor side and output side). “1-2” means the
        count depends on the variant; the variant list is in the detail view. A dash means the count was not stated. A
        descriptive encoder note is not used as a count.
      </p>
      <p>
        The IP column is a rating only when a source states one for that model. A dash means none was stated. The
        filter “IP65+” keeps stated codes of IP65 or higher (IP66, IP67, IP68). “IP67+” keeps IP67 or higher. A rating
        on one variant is not copied onto another model.
      </p>
      <h3>Dimensions</h3>
      <p>
        Dimensions come from vendor spec tables, or from vendor dimension drawings where no table exists, and from
        reseller listings only where the vendor publishes none. Length is the body length along the output axis, and
        blank means not published.
      </p>
      <h3>Encoders and IP ratings</h3>
      <p>
        Encoder counts and IP ratings were checked per model against vendor pages and manuals. An authorised-distributor
        copy of a vendor manual counts as a vendor source. Some counts come from reseller listings and are marked as
        reseller in the detail view.
      </p>
      <p>
        Damiao model names use “-2EC” for a dual encoder and “-1EC” for a single encoder. Daran PDA actuators are a
        single encoder with multi-turn counting. CubeMars IP66 and MyActuator IP54 are customization offers only, so
        they are not shown as ratings.
      </p>
    </section>
  );
}
