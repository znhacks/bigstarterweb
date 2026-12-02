export default async function SettingsLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return <div className="mx-auto w-full max-w-5xl py-2">{children}</div>;
}
