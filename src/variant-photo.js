export const unavailablePhoto='/catalogue/option-photo-unavailable.svg';
export function optionPhotos(product,variantId){const image=product.variantImages?.[variantId];return image?[image]:[unavailablePhoto];}
