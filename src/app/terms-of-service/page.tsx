import { PolicyPage } from "@/components/policy-page";
export const metadata = { title: "Service terms | MedBridge India" };
export default function Page() {
  return (
    <PolicyPage title="Service terms">
      <section>
        <h2>Care coordination and listings</h2>
        <p>
          MedBridge supports discovery, care coordination, records and
          communication. Hospitals and qualified clinicians provide medical
          assessment and treatment. A directory listing does not mean the
          provider is onboarded, currently available or independently accredited
          by MedBridge. Published attributes and fees need confirmation with the
          provider.
        </p>
      </section>
      <section>
        <h2>Estimates and confirmation</h2>
        <p>
          Planning benchmarks are illustrative. An itemised provider quote sets
          out its own inclusions, exclusions, validity and payment conditions.
          Care-plan upgrade requests ask the team to confirm scope and charges;
          they do not activate a paid package or represent a completed purchase.
        </p>
      </section>
      <section>
        <h2>Consultations and time changes</h2>
        <p>
          A booking request is not a confirmed appointment. Review the proposed
          date, timezone, specialist and exact charge before paying. A patient
          time-change request keeps the existing appointment until the provider
          accepts it. Your account and emails show the applicable time
          information. Provider availability can change; contact the team if a
          provider fails to attend.
        </p>
      </section>
      <section>
        <h2>Payments, cancellations and refunds</h2>
        <p>
          The currently implemented consultation cancellation flow requests a
          full refund of captured consultation payments. No late-cancellation or
          no-show fee is currently applied. Refund processing depends on the
          payment gateway and issuer. Test-mode payments do not transfer real
          money. Review the exact checkout currency; your card issuer may apply
          conversion charges. Hospital invoices, treatment balances and
          separately arranged partner services follow the expressly agreed
          provider terms. A manually recorded obligation or settlement reference
          does not move money.
        </p>
      </section>
      <section>
        <h2>Partner services and travel</h2>
        <p>
          A partner service request can lead to a quote and acceptance. It does
          not automatically purchase a flight, hotel, cab or visa. External
          booking websites operate their own terms. Coupon codes and branded
          partnerships are displayed only when submitted and approved with
          applicable conditions. Visa decisions remain with the responsible
          authority.
        </p>
      </section>
      <section>
        <h2>Recovery and support</h2>
        <p>
          Lifetime recovery support describes continued access to records,
          recovery check-ins and care-team communication. It does not promise
          continuous medical monitoring, unlimited clinical services or a
          medical outcome. Further consultations and services require suitable
          providers and agreed fees. For urgent symptoms, contact local
          emergency services rather than waiting for a portal reply.
        </p>
      </section>
      <section>
        <h2>Concerns and service disputes</h2>
        <p>
          Use Support & resolutions to record a concern and follow the response.
          You may reopen an unresolved support resolution. Before public
          clinical-service launch, the operator must confirm and publish its
          legal identity, jurisdiction, service responsibilities and applicable
          customer policies with professional review.
        </p>
        <a className="editorial-button mt-4" href="/workspace/support">
          Open support
        </a>
      </section>
    </PolicyPage>
  );
}
