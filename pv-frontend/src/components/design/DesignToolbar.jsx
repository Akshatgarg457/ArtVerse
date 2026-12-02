import { useRef } from 'react';
import './DesignToolbar.css';

function DesignToolbar({
  canvas,
  onAddText,
  onDeleteElement,
  selectedElement,
  onDrawingModeChange,
  drawingMode,
  onImageUpload,
  showElementsPanel,
  onToggleElementsPanel,
  onToggleAIPanel,
  showAIPanel,
}) {
  const imageInputRef = useRef(null);

  const tools = [
    {
      id: 'text',
      label: 'Add Text',
      icon: '✎',
      action: () => onAddText('Click to edit'),
      disabled: !canvas,
    },
    {
      id: 'image',
      label: 'Upload Image',
      icon: '🖼',
      action: null,
      disabled: !canvas,
    },
    {
      id: 'draw',
      label: drawingMode ? 'Done Drawing' : 'Draw',
      icon: '✏',
      action: () => {
        const newMode = !drawingMode;
        onDrawingModeChange(newMode);
        if (canvas) {
          Object.assign(canvas, { isDrawingMode: newMode });
        }
      },
      active: drawingMode,
      disabled: !canvas,
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: '🗑',
      action: onDeleteElement,
      disabled: !selectedElement,
    },
  ];

  const handleImageClick = () => {
    imageInputRef.current?.click();
  };

  return (
    <div className="design-toolbar">
      <div className="toolbar-tools">
        {tools.map((tool) => (
          <button
            key={tool.id}
            className={`toolbar-btn ${tool.active ? 'active' : ''} ${
              tool.disabled ? 'disabled' : ''
            }`}
            onClick={tool.id === 'image' ? handleImageClick : tool.action}
            disabled={tool.disabled}
            title={tool.label}
          >
            <span className="tool-icon">{tool.icon}</span>
            <span className="tool-label">{tool.label}</span>
          </button>
        ))}
      </div>

      <div className="toolbar-divider"></div>

      <button
        className={`toolbar-btn ${showElementsPanel ? 'active' : ''}`}
        onClick={onToggleElementsPanel}
        title="Toggle Elements Panel"
      >
        <span className="tool-icon">≡</span>
        <span className="tool-label">Elements</span>
      </button>

      <button
        className={`toolbar-btn ${showAIPanel ? 'active' : ''}`}
        onClick={onToggleAIPanel}
        title="Toggle AI Design Studio"
      >
        <span className="tool-icon">🤖</span>
        <span className="tool-label">AI Studio</span>
      </button>

      {/* Hidden input for image upload */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={onImageUpload}
        style={{ display: 'none' }}
        aria-label="Upload design image"
      />
    </div>
  );
}

export default DesignToolbar;
