import "./globals.css";

export const metadata = {
  title: "Store Command",
  description: "Store Command Inventory, Orders & Billing Workspace",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
