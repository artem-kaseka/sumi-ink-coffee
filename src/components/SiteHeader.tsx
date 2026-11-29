import { useEffect, useState } from 'react';

export function SiteHeader() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const updateScrollState = () => {
      setIsScrolled(window.scrollY > 24);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollState);
    };
  }, []);

  return (
    <header className={`site-header${isScrolled ? ' is-scrolled' : ''}`}>
      <div className="editorial-container site-header-inner">
        <a
          href="#top"
          className="site-brand"
          aria-label="Sumi Coffee House, back to top"
        >
          <span className="site-wordmark">Sumi</span>
          <span className="hanko-seal" aria-hidden="true">
            墨
          </span>
        </a>

        <nav className="site-nav" aria-label="Primary navigation">
          <a href="#studio" className="site-nav-link">
            Studio
          </a>
          <a href="#origins" className="site-nav-link">
            Origins
          </a>
          <a href="#menu" className="site-nav-link">
            Menu
          </a>
        </nav>
      </div>
    </header>
  );
}
