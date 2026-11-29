export function VisitFooter() {
  return (
    <footer className="visit-footer" aria-label="Visit Sumi Coffee House">
      <div className="editorial-container visit-footer-inner">
        <div className="visit-brand-col">
          <div className="visit-brand-lockup">
            <span className="visit-brand-name">Sumi Coffee House</span>
            <span className="hanko-seal hanko-seal--footer" aria-hidden="true">
              墨
            </span>
          </div>
          <p className="visit-note">
            Small-batch roasting and hand-poured coffee on Mercer Alley.
          </p>
        </div>

        <address className="visit-details">
          <p className="visit-address">148 Mercer Alley, Seattle</p>
          <p className="visit-hours tabular">Open daily, 07:30 to 18:00</p>
        </address>

        <div className="visit-end-col">
          <a href="#top" className="visit-top-link">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
