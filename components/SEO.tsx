export default function SEO({ title, description }: { title?: string; description?: string }) {
  return (
    <>
      <title>{title ? `${title} — Prince Optimo` : 'Prince Optimo'}</title>
      <meta name="description" content={description || 'Browse the Prince Optimo cigar catalog, brands and events.'} />
    </>
  );
}
