export const unavailablePhoto=globalThis.LIMI_LUX_PREVIEW?.fallback||'/catalogue/option-photo-unavailable.svg';
export function optionPhotos(product,variantId){const image=product.variantImages?.[variantId];return image?[image]:[unavailablePhoto];}
