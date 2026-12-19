export default function CallButton({ children, href = 'tel:+17185550190' }: { children?: React.ReactNode; href?: string }) {
  return (
    <a href={href} className="flex items-center gap-2 px-5 py-2.5 text-xs tracking-widest" style={{ background: 'var(--color-brass)', color: 'var(--color-obsidian)', fontFamily: 'var(--font-body)', letterSpacing: '0.1em' }}>
      {children || 'CALL'}
    </a>
  );
}
