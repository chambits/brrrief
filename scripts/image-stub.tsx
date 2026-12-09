// Stands in for next/image when rendering the single-file page: a plain <img>.
export default function Image({ alt, src, width, height }: { alt: string; src: string; width: number; height: number }) {
  return <img alt={alt} src={src} width={width} height={height} />;
}
