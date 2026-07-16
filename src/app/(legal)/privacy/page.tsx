export const metadata = {
  title: "Privacy Policy — become.dev",
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="text-text-tertiary">Last updated: July 2026</p>

      <h2>1. Controller</h2>
      <p>
        The controller for data processing on this website is:
        <br />
        <br />
        <strong>become.dev</strong>
        <br />
        [Your Name]
        <br />
        [Address]
        <br />
        Email: [your-email]@become.dev
      </p>

      <h2>2. Data we collect</h2>
      <h3>Account data</h3>
      <p>
        When you create an account, we collect your email address. This is
        necessary to provide you access to your purchased content and to
        communicate with you about your account.
      </p>

      <h3>Usage data</h3>
      <p>
        We collect anonymized usage data to understand how you use our platform.
        This includes pages visited, time spent on exercises, and completion
        status. This data is used to improve our content and your learning
        experience.
      </p>

      <h3>Payment data</h3>
      <p>
        Payment processing is handled by our Merchant of Record (Paddle/Lemon
        Squeezy). We do not store your payment card details. We only receive
        confirmation of successful payments and the associated order details
        from our payment provider.
      </p>

      <h2>3. Legal basis for processing</h2>
      <ul>
        <li>
          <strong>Contract performance (Art. 6(1)(b) GDPR)</strong>: Processing
          your account and purchase data is necessary to fulfill our contract
          with you.
        </li>
        <li>
          <strong>Legitimate interests (Art. 6(1)(f) GDPR)</strong>: We process
          usage data to improve our services and ensure security.
        </li>
      </ul>

      <h2>4. Data retention</h2>
      <p>
        We retain your account data for as long as your account is active or as
        needed to provide you services. We retain purchase records for the
        legally required period for tax and accounting purposes (typically 10
        years in Germany).
      </p>

      <h2>5. Your rights</h2>
      <p>Under GDPR, you have the right to:</p>
      <ul>
        <li>Access your personal data</li>
        <li>Rectify inaccurate data</li>
        <li>Request deletion of your data</li>
        <li>Restrict processing</li>
        <li>Data portability</li>
        <li>Object to processing</li>
      </ul>
      <p>
        To exercise these rights, contact us at [your-email]@become.dev.
      </p>

      <h2>6. Cookies</h2>
      <p>
        We use only essential cookies required for the functioning of the
        website (authentication, preferences). We do not use tracking cookies or
        share data with advertising networks.
      </p>

      <h2>7. Third-party services</h2>
      <h3>Supabase (Authentication & Database)</h3>
      <p>
        We use Supabase for authentication and data storage. Supabase processes
        data in accordance with GDPR. See their privacy policy at{" "}
        <a
          href="https://supabase.com/privacy"
          target="_blank"
          rel="noopener noreferrer"
        >
          supabase.com/privacy
        </a>
        .
      </p>

      <h3>Payment Provider</h3>
      <p>
        Payments are processed by [Paddle/Lemon Squeezy] as our Merchant of
        Record. They handle all payment data and are responsible for payment-related
        data processing. See their privacy policy for details.
      </p>

      <h2>8. Data security</h2>
      <p>
        We implement appropriate technical and organizational measures to
        protect your data, including encryption in transit and at rest, secure
        authentication, and regular security reviews.
      </p>

      <h2>9. Changes to this policy</h2>
      <p>
        We may update this privacy policy from time to time. We will notify you
        of significant changes via email or a notice on our website.
      </p>

      <h2>10. Contact & complaints</h2>
      <p>
        For questions about this policy or to exercise your rights, contact us
        at [your-email]@become.dev.
      </p>
      <p>
        You also have the right to lodge a complaint with a supervisory
        authority, in particular in the EU member state of your residence or
        place of work.
      </p>
    </>
  );
}
