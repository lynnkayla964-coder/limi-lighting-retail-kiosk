import React from 'react';
import {Button} from '@base-ui/react/button';
import ChevronLeft from 'lucide-react/icons/chevron-left';
import ChevronRight from 'lucide-react/icons/chevron-right';
import Heart from 'lucide-react/icons/heart';
import Search from 'lucide-react/icons/search';
import SlidersHorizontal from 'lucide-react/icons/sliders-horizontal';
import {selectionKey} from '../shared/selection.mjs';

export function TvVoiceCaption({state, status, reply}) {
  const visible = Boolean(status || reply);
  return <section className="tv-voice" data-state={state} data-visible={visible}
    aria-label="Lighting adviser">
    <span className="tv-voice-indicator" aria-hidden="true"><i/><i/><i/></span>
    <div className="tv-voice-caption" role="status">
      {status && <span>{status}</span>}
      {reply && <p>{reply}</p>}
    </div>
  </section>;
}

export function TvStorefront({
  view, products, isSaved, recommendation, spoken, money, onProduct,
  page, pageSize, columns, onPage, categories, category, onCategory,
  query, filtered, onSearch, onFilter, onClear, onExplore
}) {
  const pageCount = Math.max(1, Math.ceil(products.length / pageSize));
  const first = Math.min(page, pageCount - 1) * pageSize;
  const items = products.slice(first, first + pageSize);
  const catalogue = view === 'catalogue';

  return <>
    {catalogue && <>
      <div className="tv-store-tools" data-tv-row>
        <Button className="tv-tool" onClick={onSearch}><Search size={20}/> {query || 'Search collection'}</Button>
        <Button className={'tv-tool' + (filtered ? ' selected' : '')} onClick={onFilter}>
          <SlidersHorizontal size={20}/> Filter &amp; sort{filtered ? ' •' : ''}
        </Button>
        {(query || filtered) && <Button className="tv-tool" onClick={onClear}>Clear search and filters</Button>}
      </div>
      <div className="tv-store-categories" data-tv-row aria-label="Lighting categories">
        {categories.map(name => <Button key={name} className="chip" aria-pressed={name === category}
          onClick={() => onCategory(name)}>{name}</Button>)}
      </div>
    </>}
    {items.length ? <>
      <div className="tv-store-grid" style={{'--tv-columns': columns}} data-tv-grid>
        {items.map(product => {
          const variantId = product.selectedVariantId;
          const pick = recommendation(product.id, variantId);
          const shortlisted = variantId ? isSaved(product.id, variantId)
            : product.variants.some(variant => isSaved(product.id, variant.id));
          const key = selectionKey(product.id, variantId);
          const fromPrice = !product.selectedVariantId && product.variants.some(variant => variant.price !== product.price);
          return <article key={key} className={'tv-store-card product-card' + (spoken === key ? ' spoken' : '')}
            data-product-id={product.id} data-variant-id={variantId}>
            <Button className="tv-product" onClick={() => onProduct(product)}>
              <span className="tv-product-media">
                <img src={pick?.image || product.images[0]} alt="" decoding="async"/>
                {shortlisted && <span className="tv-saved" aria-label="Shortlisted"><Heart size={17} fill="currentColor"/></span>}
              </span>
              <span className="tv-product-name">{product.name}</span>
              <span className="tv-product-meta">
                <span>{pick?.variantTitle || product.category}</span>
                <strong>{fromPrice ? 'From ' : ''}{money(product.price)}</strong>
              </span>
            </Button>
            {pick?.reason && <p className="reason">{pick.reason}
              {!!pick.checks?.length && <span className="fit-checks">To confirm: {pick.checks.join(' · ')}</span>}
            </p>}
          </article>;
        })}
      </div>
      <div className="tv-store-pages" data-tv-row>
        <span aria-live="polite">{first + 1}–{first + items.length} of {products.length} {view === 'saved' ? 'saved lights' : 'lights'}</span>
        {pageCount > 1 && <div className="tv-page-actions">
          <Button className="tv-tool" aria-disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft size={20}/> Previous</Button>
          <Button className="tv-tool" aria-disabled={page >= pageCount - 1} onClick={() => onPage(page + 1)}>Next <ChevronRight size={20}/></Button>
        </div>}
      </div>
    </> : <div className="empty tv-store-empty" data-tv-row>
      <h2>{view === 'saved' ? 'Your shortlist is empty' : 'No lights found'}</h2>
      <p>{view === 'saved' ? 'Open a light to add it to your shortlist.' : 'Try a different search or clear your filters.'}</p>
      <Button className="primary" onClick={onExplore}>Explore all lighting</Button>
    </div>}
  </>;
}
