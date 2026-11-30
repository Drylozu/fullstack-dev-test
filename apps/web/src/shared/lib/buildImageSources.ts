export const SMALL_IMAGE_WIDTH = 400;
export const LARGE_IMAGE_WIDTH = 800;

export type ImageSources = {
  src: string;
  smallSrc: string;
  srcSet: string;
};

const EXTENSION_BEFORE_QUERY_OR_HASH = /(\.[^./?#]+)?(?=[?#]|$)/;

function withWidthSuffix(imageUrl: string, width: number): string {
  return imageUrl.replace(EXTENSION_BEFORE_QUERY_OR_HASH, (extension) => `-${width}${extension}`);
}

export function buildImageSources(imageUrl: string): ImageSources {
  const smallSrc = withWidthSuffix(imageUrl, SMALL_IMAGE_WIDTH);
  return {
    src: imageUrl,
    smallSrc,
    srcSet: `${smallSrc} ${SMALL_IMAGE_WIDTH}w, ${imageUrl} ${LARGE_IMAGE_WIDTH}w`,
  };
}
