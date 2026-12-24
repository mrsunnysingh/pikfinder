import Navbar from '../Navbar';
import Footer from '../Footer';

export function AppShell({ children }) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}
