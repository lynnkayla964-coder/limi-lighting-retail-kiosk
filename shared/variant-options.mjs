// Shopify option values can contain slashes themselves. Its explicit values
// take precedence over splitting the display title.
export function variantOptions(variant){return Array.isArray(variant?.options)&&variant.options.length?variant.options:String(variant?.title||'').split(' / ');}
