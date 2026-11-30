import { buildImageSources } from './buildImageSources';

describe('buildImageSources', () => {
  it('uses the original image as src and the 400 px variant as smallSrc', () => {
    expect(buildImageSources('/images/products/monitor-27-qhd.webp')).toEqual({
      src: '/images/products/monitor-27-qhd.webp',
      smallSrc: '/images/products/monitor-27-qhd-400.webp',
      srcSet:
        '/images/products/monitor-27-qhd-400.webp 400w, /images/products/monitor-27-qhd.webp 800w',
    });
  });

  it('keeps the query string after the extension', () => {
    expect(buildImageSources('/images/products/teclado.webp?v=2').smallSrc).toBe(
      '/images/products/teclado-400.webp?v=2',
    );
  });

  it('keeps the hash after the extension', () => {
    expect(buildImageSources('/images/products/teclado.webp#top').smallSrc).toBe(
      '/images/products/teclado-400.webp#top',
    );
  });

  it('ignores dots in folder names', () => {
    expect(buildImageSources('/images/v1.2/teclado.webp').smallSrc).toBe(
      '/images/v1.2/teclado-400.webp',
    );
  });

  it('appends the width when the url has no extension', () => {
    expect(buildImageSources('/images/v1.2/teclado').smallSrc).toBe('/images/v1.2/teclado-400');
  });

  it('works with absolute urls', () => {
    expect(buildImageSources('https://cdn.example.com/products/teclado.webp').smallSrc).toBe(
      'https://cdn.example.com/products/teclado-400.webp',
    );
  });
});
