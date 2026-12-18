import { useState } from 'react';
import { ProductSilhouette } from './ProductSilhouettes';
import './StudioMockupGallery.css';

const VIEWS = [
  { id: 'front', label: 'Front', side: 'front' },
  { id: 'back', label: 'Back', side: 'back' },
  { id: 'collar', label: 'Collar closeup', side: 'front', crop: true },
  { id: 'neck', label: 'Inner neck', side: 'back', crop: true },
  { id: 'detail', label: 'Print detail', side: 'front', detail: true },
  { id: 'back-detail', label: 'Back print detail', side: 'back', detail: true },
];

export default function StudioMockupGallery({ product, selectedType, color, frontArtwork, backArtwork }) {
  const [viewId, setViewId] = useState(() => frontArtwork ? 'front' : backArtwork ? 'back' : 'front');
  const [expanded, setExpanded] = useState(false);
  const [size, setSize] = useState('L');
  const [scale, setScale] = useState(100);
  const [showScaling, setShowScaling] = useState(false);
  const apparel = ['t-shirt', 'hoodie'].includes(product.id);
  const views = VIEWS.filter(view => apparel || !view.crop);
  const view = views.find(item => item.id === viewId) || views[0];
  const sizeScale = { XS: .82, S: .88, M: .94, L: 1, XL: 1.04, '2XL': 1.08, '3XL': 1.12 }[size];
  const renderMockup = (item) => {
    const artwork = item.side === 'front' ? frontArtwork : backArtwork;
    return (
      <div className={`studio-mockup-figure ${item.crop ? 'is-collar' : ''} ${item.detail ? 'is-detail' : ''}`}>
        <div className="studio-mockup-product">
          <ProductSilhouette categoryId={product.id} typeId={selectedType.silhouette || selectedType.id} color={color} placement={item.side} />
          {artwork && <img src={artwork} alt="" style={{ transform: `translateX(-50%) scale(${scale / 100 * sizeScale})` }} />}
        </div>
      </div>
    );
  };
  return (
    <section className="studio-mockup-gallery" aria-label="Product mockups">
      <div className="studio-mockup-large" role="img" aria-label={`${selectedType.name}, ${view.label}, size ${size}`}>
        {renderMockup(view)}
      </div>
      <aside className="studio-mockup-settings">
        <h2>Mockup view</h2>
        <div className="studio-mockup-thumbnails">
          {(expanded ? views : views.slice(0, 4)).map(item => (
            <button type="button" key={item.id} aria-pressed={view.id === item.id} onClick={() => setViewId(item.id)}>
              {renderMockup(item)}<span>{item.label}</span>
            </button>
          ))}
        </div>
        {views.length > 4 && <button type="button" className="studio-mockup-link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? '− Show fewer' : '+ Show more'}</button>}
        {apparel && <label className="studio-mockup-size">Preview size
          <select value={size} onChange={event => setSize(event.target.value)}>
            {['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'].map(value => <option key={value}>{value}</option>)}
          </select>
        </label>}
        <button type="button" className="studio-mockup-link" aria-expanded={showScaling} onClick={() => setShowScaling(!showScaling)}>Design scaling</button>
        {showScaling && <label className="studio-mockup-scale">Preview artwork scale · {scale}%
          <input aria-label="Preview artwork scale" type="range" min="50" max="140" value={scale} onChange={event => setScale(Number(event.target.value))} />
          <small>Preview adjustment. Edit the canvas to change the saved print size.</small>
        </label>}
      </aside>
    </section>
  );
}
