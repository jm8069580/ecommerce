export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main>
      <h1 className="sr-only">BasicTechShop</h1>
      {children}
    </main>
  );
}
