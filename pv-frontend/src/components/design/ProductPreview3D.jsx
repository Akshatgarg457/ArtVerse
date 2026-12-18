import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Decal, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import './ProductPreview3D.css';

const MODEL_URL = '/models/shirt.glb';
const MODEL_ATTRIBUTION_URL = 'https://poly.pizza/m/oZOt671DyI';
const LICENSE_URL = 'https://creativecommons.org/licenses/by/3.0/';
const CAMERA_TARGET = [0, 0.48, 0];
const VIEW_POSITIONS = {
  front: [0, 0.54, 1.85],
  back: [0, 0.54, -1.85],
  angle: [1.15, 0.72, 1.45],
};

function hasWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!context) return false;
    const loseContext = context.getExtension('WEBGL_lose_context');
    loseContext?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function useArtworkTexture(url) {
  const [texture, setTexture] = useState(null);
  const textureRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    if (!url) {
      const timer = window.setTimeout(() => {
        if (cancelled) return;
        textureRef.current?.dispose();
        textureRef.current = null;
        setTexture(null);
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      if (cancelled) return;
      const next = new THREE.Texture(image);
      next.colorSpace = THREE.SRGBColorSpace;
      next.anisotropy = 4;
      next.needsUpdate = true;
      textureRef.current?.dispose();
      textureRef.current = next;
      setTexture(next);
    };
    image.onerror = () => {
      if (!cancelled) setTexture(null);
    };
    image.src = url;

    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(
    () => () => {
      textureRef.current?.dispose();
      textureRef.current = null;
    },
    [],
  );

  return texture;
}

function ShirtModel({
  colorHex,
  artworkUrl,
  frontArtworkUrl,
  backArtworkUrl,
  placement = 'front',
  onReady,
}) {
  const { nodes } = useGLTF(MODEL_URL);
  const mesh = useMemo(
    () => Object.values(nodes).find((node) => node.isMesh) ?? null,
    [nodes],
  );

  const effectiveFrontUrl = frontArtworkUrl || (placement !== 'back' ? artworkUrl : null);
  const effectiveBackUrl = backArtworkUrl || (placement === 'back' ? artworkUrl : null);

  const frontTexture = useArtworkTexture(effectiveFrontUrl);
  const backTexture = useArtworkTexture(effectiveBackUrl);

  useEffect(() => {
    onReady();
  }, [onReady]);

  if (!mesh) {
    throw new Error('The 3D model does not contain a renderable mesh.');
  }

  return (
    <group position={[0, -0.1, 0]}>
      <mesh geometry={mesh.geometry}>
        <meshStandardMaterial
          color={colorHex || '#ffffff'}
          roughness={0.82}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
        {/* Front Decal Artwork */}
        {frontTexture && (
          <Decal
            position={[0, 0.58, 0.12]}
            rotation={[0, 0, 0]}
            scale={[0.42, 0.46, 0.35]}
            map={frontTexture}
            depthTest={true}
            polygonOffsetFactor={-4}
          />
        )}
        {/* Back Decal Artwork */}
        {backTexture && (
          <Decal
            position={[0, 0.58, -0.12]}
            rotation={[0, Math.PI, 0]}
            scale={[0.42, 0.46, 0.35]}
            map={backTexture}
            depthTest={true}
            polygonOffsetFactor={-4}
          />
        )}
      </mesh>
    </group>
  );
}

function CameraController({ view, action }) {
  const { camera, size } = useThree();
  const controlsRef = useRef(null);

  const fitDistance = useMemo(() => {
    const aspect = Math.max(0.4, size.width / Math.max(1, size.height));
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const distanceForWidth = 0.55 / (Math.tan(halfFov) * aspect);
    const distanceForHeight = 0.45 / Math.tan(halfFov);
    return THREE.MathUtils.clamp(Math.max(distanceForWidth, distanceForHeight), 1.35, 3.2);
  }, [camera.fov, size.width, size.height]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !action) return;

    if (action.type === 'zoom') {
      const direction = camera.position.clone().sub(controls.target);
      const nextDistance = THREE.MathUtils.clamp(
        direction.length() * (action.direction === 'in' ? 0.82 : 1.22),
        0.8,
        3.5,
      );
      camera.position.copy(controls.target).add(direction.setLength(nextDistance));
      controls.update();
      return;
    }

    const targetPosition = VIEW_POSITIONS[view] ?? VIEW_POSITIONS.front;
    const target = new THREE.Vector3(...CAMERA_TARGET);
    const direction = new THREE.Vector3(...targetPosition).sub(target).normalize();
    camera.position.copy(target).add(direction.multiplyScalar(fitDistance));
    controls.target.copy(target);
    controls.update();
  }, [action, camera, fitDistance, view]);

  return (
    <OrbitControls
      ref={controlsRef}
      target={CAMERA_TARGET}
      enablePan={true}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.8}
      zoomSpeed={0.9}
      minDistance={0.8}
      maxDistance={3.5}
      minPolarAngle={Math.PI / 4}
      maxPolarAngle={Math.PI / 1.7}
    />
  );
}

function Scene({ colorHex, artworkUrl, frontArtworkUrl, backArtworkUrl, placement, view, action, onReady }) {
  return (
    <>
      <ambientLight intensity={1.4} />
      <directionalLight position={[2.5, 4, 3]} intensity={2.2} castShadow />
      <directionalLight position={[-3, 2.5, -2]} intensity={1.1} />
      <directionalLight position={[0, -0.5, 2.5]} intensity={0.4} />
      {/* Contact Shadow on Studio Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]}>
        <circleGeometry args={[0.7, 32]} />
        <meshBasicMaterial color="#000000" opacity={0.14} transparent />
      </mesh>
      <Suspense fallback={null}>
        <ShirtModel
          colorHex={colorHex}
          artworkUrl={artworkUrl}
          frontArtworkUrl={frontArtworkUrl}
          backArtworkUrl={backArtworkUrl}
          placement={placement}
          onReady={onReady}
        />
      </Suspense>
      <CameraController view={view} action={action} />
    </>
  );
}

class PreviewErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    this.props.onError?.(error);
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function UnsupportedNote({ productName }) {
  if (!productName) {
    return (
      <p className="cm-preview3d__note">
        No product selected yet. This T-shirt preview is illustrative — choose a product to link the
        design to a real variant.
      </p>
    );
  }

  const looksLikeShirt = /t[\s-]?shirt|\btee\b/i.test(productName);
  if (looksLikeShirt) {
    return (
      <p className="cm-preview3d__note">
        Illustrative T-shirt preview. Your product’s exact fit, fabric and print position may differ.
      </p>
    );
  }

  return (
    <p className="cm-preview3d__note is-warning">
      The 3D preview currently models a T-shirt. “{productName}” may have a different shape — the 2D
      canvas remains the source of truth.
    </p>
  );
}

function ProductPreview3D({
  artworkUrl,
  frontArtworkUrl,
  backArtworkUrl,
  hasArtwork = false,
  placement = 'front',
  onPlacementChange,
  productName = '',
  productColor = '',
  colorHex = '',
  colorOptions = [],
  selectedColorKey = '',
  onColorSelect,
  active = true,
  disabled = false,
}) {
  const [webglAvailable] = useState(() => hasWebGLSupport());
  const [selectedView, setSelectedView] = useState(null);
  const [modelReady, setModelReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [cameraAction, setCameraAction] = useState({ type: 'view', direction: null, nonce: 0 });
  const actionNonceRef = useRef(0);

  const defaultView = placement === 'back' ? 'back' : 'front';
  const view = selectedView ?? defaultView;

  const handleReady = useCallback(() => {
    setModelReady(true);
    setLoadFailed(false);
  }, []);

  const handleError = useCallback(() => {
    setLoadFailed(true);
  }, []);

  const triggerAction = (next) => {
    actionNonceRef.current += 1;
    setCameraAction({ ...next, nonce: actionNonceRef.current });
  };

  const changeView = (nextView) => {
    setSelectedView(nextView);
    triggerAction({ type: 'view', direction: null });
  };

  const resetCamera = () => {
    setSelectedView(null);
    triggerAction({ type: 'view', direction: null });
  };

  const zoom = (direction) => {
    triggerAction({ type: 'zoom', direction });
  };

  const retryPreview = () => {
    setModelReady(false);
    setLoadFailed(false);
    setPreviewKey((key) => key + 1);
  };

  const artworkSideLabel = placement === 'back' ? 'Back' : 'Front';
  const fallback = (
    <div className="cm-preview3d__fallback" role="alert">
      <span className="cm-preview3d__fallback-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 4 21 20H3L12 4Z" strokeLinejoin="round" />
          <path d="M12 10v4.5M12 17.2v.3" strokeLinecap="round" />
        </svg>
      </span>
      <div>
        <h3>3D preview could not load</h3>
        <p>
          The model or WebGL renderer is unavailable. Your 2D design still works and can be saved.
        </p>
        <button type="button" className="cm-preview3d__retry" onClick={retryPreview}>
          Retry 3D preview
        </button>
      </div>
    </div>
  );

  return (
    <section className="cm-preview3d" aria-labelledby="cm-preview3d-title">
      <header className="cm-preview3d__head">
        <div>
          <span className="cm-preview3d__eyebrow">Live 3D preview</span>
          <h2 id="cm-preview3d-title">See it on the shirt</h2>
          <p>
            Drag to rotate, use the wheel or pinch to zoom. The artwork on this shirt is generated
            from the 2D canvas, so every edit appears here.
          </p>
        </div>
        <span className="cm-preview3d__side-badge">
          <span aria-hidden="true" />
          Artwork on {artworkSideLabel.toLowerCase()}
        </span>
      </header>

      <div className="cm-preview3d__stage-wrap">
        <div
          className="cm-preview3d__stage"
          aria-label={`Interactive 3D T-shirt preview with artwork on the ${artworkSideLabel.toLowerCase()}. Drag to rotate, scroll or pinch to zoom.`}
        >
          {!webglAvailable ? (
            <div className="cm-preview3d__fallback" role="alert">
              <span className="cm-preview3d__fallback-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" strokeLinejoin="round" />
                  <path d="M4 7.5 12 12l8-4.5M12 12v9" strokeLinejoin="round" />
                </svg>
              </span>
              <div>
                <h3>3D is not supported in this browser</h3>
                <p>
                  WebGL is unavailable, so the interactive preview cannot render. The 2D editor is
                  fully usable and your design will still save.
                </p>
              </div>
            </div>
          ) : (
            <PreviewErrorBoundary key={previewKey} onError={handleError} fallback={fallback}>
              <Canvas
                camera={{ position: VIEW_POSITIONS.front, fov: 35, near: 0.1, far: 10 }}
                dpr={[1, 1.75]}
                frameloop={active ? 'always' : 'never'}
                gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
                flat
              >
                <Scene
                  colorHex={colorHex}
                  artworkUrl={artworkUrl}
                  frontArtworkUrl={frontArtworkUrl}
                  backArtworkUrl={backArtworkUrl}
                  placement={placement}
                  view={view}
                  action={cameraAction}
                  onReady={handleReady}
                />
              </Canvas>
            </PreviewErrorBoundary>
          )}

          {webglAvailable && !modelReady && !loadFailed && (
            <div className="cm-preview3d__loading" role="status" aria-live="polite">
              <span className="cm-preview3d__spinner" aria-hidden="true" />
              <span>Loading the 3D model…</span>
            </div>
          )}

          {webglAvailable && (
            <>
              <div className="cm-preview3d__view-controls" role="group" aria-label="Camera view">
                {[
                  { id: 'front', label: 'Front' },
                  { id: 'back', label: 'Back' },
                  { id: 'angle', label: 'Angle' },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={view === option.id ? 'is-active' : ''}
                    onClick={() => changeView(option.id)}
                    aria-pressed={view === option.id}
                    disabled={!modelReady || loadFailed}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="cm-preview3d__zoom-controls" role="group" aria-label="Camera zoom">
                <button
                  type="button"
                  onClick={() => zoom('out')}
                  aria-label="Zoom out"
                  disabled={!modelReady || loadFailed}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                    <path d="M5 12h14" strokeLinecap="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => zoom('in')}
                  aria-label="Zoom in"
                  disabled={!modelReady || loadFailed}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={resetCamera}
                  aria-label="Reset camera"
                  title="Reset camera"
                  disabled={!modelReady || loadFailed}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <path d="M4 4v6h6M20 20v-6h-6" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M5.6 15A7 7 0 0 0 18 17.4M18.4 9A7 7 0 0 0 6 6.6" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              {!hasArtwork && modelReady && (
                <p className="cm-preview3d__empty-hint">
                  Add text, a shape or artwork on the 2D canvas and it will appear here.
                </p>
              )}
            </>
          )}
        </div>

        <div className="cm-preview3d__stage-caption">
          <span>
            <span
              className={`cm-preview3d__color-dot ${colorHex ? '' : 'is-unknown'}`}
              style={colorHex ? { backgroundColor: colorHex } : undefined}
              aria-hidden="true"
            />
            {productColor || 'Default shirt color'}
          </span>
          <span>{placement === 'back' ? 'Back print' : 'Front print'}</span>
        </div>
      </div>

      <div className="cm-preview3d__footer">
        <div className="cm-preview3d__footer-block">
          <span className="cm-preview3d__footer-label">Product color</span>
          {colorOptions.length > 0 ? (
            <div className="cm-preview3d__colors" role="group" aria-label="Product color">
              {colorOptions.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={`cm-preview3d__color ${
                    selectedColorKey === option.key ? 'is-selected' : ''
                  }`}
                  onClick={() => onColorSelect?.(option.variantId)}
                  aria-pressed={selectedColorKey === option.key}
                  title={option.color}
                  aria-label={`Product color: ${option.color}`}
                  disabled={disabled}
                >
                  <span
                    className={`cm-preview3d__color-swatch ${option.hex ? '' : 'is-unknown'}`}
                    style={option.hex ? { backgroundColor: option.hex } : undefined}
                    aria-hidden="true"
                  />
                  <span>{option.color}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="cm-preview3d__footer-value">Follows the selected product variant.</p>
          )}
        </div>

        <div className="cm-preview3d__footer-block">
          <span className="cm-preview3d__footer-label">Artwork side</span>
          <div className="cm-preview3d__placement" role="group" aria-label="Artwork side">
            {['front', 'back'].map((side) => (
              <button
                key={side}
                type="button"
                className={placement === side ? 'is-active' : ''}
                onClick={() => onPlacementChange?.(side)}
                aria-pressed={placement === side}
                disabled={disabled || !onPlacementChange}
              >
                {side === 'front' ? 'Front' : 'Back'}
              </button>
            ))}
          </div>
          <p className="cm-preview3d__footer-value">
            One artwork is saved per design and printed on the selected side.
          </p>
        </div>
      </div>

      <UnsupportedNote productName={productName} />

      <p className="cm-preview3d__attribution">
        3D model: “T Shirt” by Nour, licensed{' '}
        <a href={LICENSE_URL} target="_blank" rel="noreferrer noopener">
          CC BY 3.0
        </a>
        , via{' '}
        <a href={MODEL_ATTRIBUTION_URL} target="_blank" rel="noreferrer noopener">
          Poly Pizza
        </a>
        . Model optimized for web (about 150 KB). The 2D canvas remains the source of truth.
      </p>
    </section>
  );
}

useGLTF.preload(MODEL_URL);

export default ProductPreview3D;
