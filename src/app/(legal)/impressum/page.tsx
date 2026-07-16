export const metadata = {
  title: "Impressum — become.dev",
};

export default function ImpressumPage() {
  return (
    <>
      <h1>Impressum</h1>
      <p className="text-text-tertiary">
        Information according to § 5 TMG (German Telemedia Act)
      </p>

      <h2>Contact</h2>
      <p>
        <strong>become.dev</strong>
        <br />
        [Your Name]
        <br />
        [Street Address]
        <br />
        [Postal Code, City]
        <br />
        Germany
      </p>
      <p>
        Email: [your-email]@become.dev
      </p>

      <h2>VAT ID</h2>
      <p>
        VAT identification number according to § 27a UStG:
        <br />
        [Your VAT ID or "Not applicable for small businesses under § 19 UStG"]
      </p>

      <h2>Responsible for content</h2>
      <p>
        According to § 55 Abs. 2 RStV:
        <br />
        [Your Name]
        <br />
        [Address as above]
      </p>

      <h2>Dispute resolution</h2>
      <p>
        The European Commission provides a platform for online dispute resolution
        (ODR):{" "}
        <a
          href="https://ec.europa.eu/consumers/odr"
          target="_blank"
          rel="noopener noreferrer"
        >
          https://ec.europa.eu/consumers/odr
        </a>
      </p>
      <p>
        We are not willing or obliged to participate in dispute resolution
        proceedings before a consumer arbitration board.
      </p>

      <h2>Liability for content</h2>
      <p>
        As a service provider, we are responsible for our own content on these
        pages according to § 7 Abs.1 TMG. According to §§ 8 to 10 TMG, however,
        we are not obligated to monitor transmitted or stored third-party
        information or to investigate circumstances that indicate illegal
        activity.
      </p>
      <p>
        Obligations to remove or block the use of information under general laws
        remain unaffected. However, liability in this regard is only possible
        from the point in time at which we become aware of a specific legal
        violation. Upon becoming aware of such violations, we will remove this
        content immediately.
      </p>

      <h2>Liability for links</h2>
      <p>
        Our offer contains links to external websites of third parties, on whose
        contents we have no influence. Therefore, we cannot assume any liability
        for these external contents. The respective provider or operator of the
        pages is always responsible for the contents of the linked pages.
      </p>
    </>
  );
}
