// Stands in for next/image when rendering the single-file page: a plain <img>.
export default function Image({ alt, src, width, height }: { alt: string; src: string; width: number; height: number }) {
  // The page is one static file with its images inlined, so next/image's optimiser has nothing to do.
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt} src={src} width={width} height={height} />;
}
