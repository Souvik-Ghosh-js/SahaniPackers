import '@fontsource-variable/inter';
import './globals.css';
import Providers from './providers.jsx';

export const metadata = {
  title: 'Sahani Packers & Movers: Operations CRM',
  description: 'Jobs, escalations, promises, inventory and crew accountability for Sahani Packers & Movers.',
  icons: { icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%23e35a1c'/><text x='16' y='21' font-size='14' font-family='Arial' font-weight='700' fill='white' text-anchor='middle'>SP</text></svg>" },
};
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return <html lang="en"><body><Providers>{children}</Providers></body></html>;
}
