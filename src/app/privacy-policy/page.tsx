import { PolicyPage } from "@/components/policy-page";
export const metadata = {
  title: "Privacy and medical records | MedBridge India",
};
export default function Page() {
  return (
    <PolicyPage title="Privacy & your records">
      <section>
        <h2>What the portal stores</h2>
        <p>
          Your account contact details, country, timezone and display
          preferences support care coordination. Cases may include your
          questions, selected reports, quotes, appointment records, travel
          arrangements, messages and recovery check-ins. Only share information
          needed for your request.
        </p>
      </section>
      <section>
        <h2>Who can access it</h2>
        <p>
          Your private vault is associated with your account. Attaching a vault
          report to a case creates a separate case copy for authorised care
          participants. Assigned specialists, relevant hospital staff and
          authorised operations staff access information needed for their work.
          Family access is explicit, time-limited and revocable. Partner service
          requests share the service information and contact details you consent
          to share; they do not share your medical reports.
        </p>
      </section>
      <section>
        <h2>AI processing and external services</h2>
        <p>
          When you choose AI analysis or share a report with the care assistant,
          relevant extracted text may be processed by the configured AI
          provider. Automated summaries can be wrong and do not diagnose or
          prescribe. Supabase provides account, database and file services;
          configured email, Razorpay and LiveKit services process the
          information needed to deliver their functions. The browser asks
          separately for microphone, camera and location permissions. Exact
          location is not required to create an account.
        </p>
      </section>
      <section>
        <h2>Security and limits</h2>
        <p>
          Access controls, private storage and short-lived report links protect
          records. A link or downloaded file cannot be recalled once disclosed.
          Malware scanning depends on the deployed scanner; a configured strict
          scan mode blocks files until a successful scan. No software
          configuration by itself establishes legal compliance, clinical quality
          or a certification. This page makes no HIPAA certification claim.
        </p>
      </section>
      <section>
        <h2>Copies, retention and deletion</h2>
        <p>
          You can download your records, review report-access history, revoke
          new access to a case report and request a privacy review. Reviewers
          record the scope, decision and any retained records. Personal-vault
          deletion removes those vault objects; separately shared case copies,
          medical and payment records or backup copies may need a separate
          retention decision. A completed vault deletion is not represented as
          erasure of all clinical records or backups.
        </p>
      </section>
      <section>
        <h2>Corrections and contact</h2>
        <p>
          Use Support & resolutions in your signed-in workspace for corrections,
          privacy requests or access concerns. Your request has a reference,
          response history and review status. Do not send emergencies through a
          support queue. A verified legal entity, operating address, grievance
          contact and applicable jurisdiction must be published before a public
          clinical-service launch; no unverified contact or company registration
          is represented here.
        </p>
        <a className="editorial-button mt-4" href="/workspace/privacy">
          Open privacy requests
        </a>
      </section>
    </PolicyPage>
  );
}
