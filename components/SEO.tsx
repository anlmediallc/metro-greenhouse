export default function SEO({ title, description }: { title?: string; description?: string }) {
  return (
    <>
      <title>{title ? `${title} — Metro Greenhouse` : 'Metro Greenhouse'}</title>
      <meta name="description" content={description || 'Browse the Metro Greenhouse catalog, brands and events.'} />
    </>
  );
}
