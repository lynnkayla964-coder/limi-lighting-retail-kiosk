// Validated adviser results own their order and exact-option price. Browse filters
// belong to the catalogue and must not silently hide a new voice recommendation.
export function recommendedProducts(products=[],recommendations=[]){return recommendations.flatMap(rec=>{const product=products.find(p=>String(p.id)===String(rec.id));return product?[{...product,price:rec.price??product.price,selectedVariantId:rec.variantId||product.selectedVariantId}]:[];});}
