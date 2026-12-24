export function SiteFooter({ name }: { name: string }) {
  return (
    <footer className="border-t border-border px-4 py-4 text-sm sm:px-8">
      <p>{name}</p>
    </footer>
  );
}
