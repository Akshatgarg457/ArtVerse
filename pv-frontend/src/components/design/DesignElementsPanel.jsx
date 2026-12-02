import { useState, useEffect } from 'react';
import './DesignElementsPanel.css';

function DesignElementsPanel({ canvas, selectedElement, onElementSelect }) {
  const [elements, setElements] = useState([]);

  useEffect(() => {
    if (!canvas) return;

    const updateElements = () => {
      const objects = canvas.getObjects();
      setElements(
        objects.map((obj, idx) => ({
          id: obj.__designId || `element-${idx}`,
          name: obj.name || `${obj.type || 'object'} ${idx + 1}`,
          type: obj.type,
          object: obj,
          visible: !obj.opacity || obj.opacity > 0,
          locked: obj.selectable === false,
        }))
      );
    };

    updateElements();
    canvas.on('object:added', updateElements);
    canvas.on('object:removed', updateElements);
    canvas.on('object:modified', updateElements);

    return () => {
      canvas.off('object:added', updateElements);
      canvas.off('object:removed', updateElements);
      canvas.off('object:modified', updateElements);
    };
  }, [canvas]);

  const handleElementClick = (element) => {
    onElementSelect(element.object);
  };

  const handleToggleVisibility = (element, e) => {
    e.stopPropagation();
    if (element.object) {
      element.object.opacity = element.visible ? 0 : 1;
      if (canvas) {
        canvas.renderAll();
      }
    }
  };

  const handleToggleLock = (element, e) => {
    e.stopPropagation();
    if (element.object) {
      element.object.selectable = element.locked;
      element.object.evented = element.locked;
      if (canvas) {
        canvas.renderAll();
      }
    }
  };

  const getElementIcon = (type) => {
    switch (type) {
      case 'text':
      case 'itext':
        return '✎';
      case 'image':
        return '🖼';
      case 'rect':
        return '▪';
      case 'circle':
        return '●';
      case 'path':
        return '✏';
      default:
        return '◆';
    }
  };

  return (
    <div className="design-elements-panel">
      <div className="elements-header">
        <h4>Elements</h4>
        <span className="elements-count">{elements.length}</span>
      </div>

      {elements.length === 0 ? (
        <div className="elements-empty">
          <p>No elements yet</p>
          <span className="empty-hint">Add text or images to get started</span>
        </div>
      ) : (
        <div className="elements-list">
          {elements.map((element) => (
            <div
              key={element.id}
              className={`element-item ${
                selectedElement === element.object ? 'active' : ''
              }`}
              onClick={() => handleElementClick(element)}
            >
              <div className="element-main">
                <span className="element-icon">{getElementIcon(element.type)}</span>
                <div className="element-info">
                  <div className="element-name">{element.name}</div>
                  <div className="element-type">{element.type}</div>
                </div>
              </div>

              <div className="element-controls">
                <button
                  className={`element-control visibility ${
                    element.visible ? 'visible' : 'hidden'
                  }`}
                  onClick={(e) => handleToggleVisibility(element, e)}
                  title={element.visible ? 'Hide' : 'Show'}
                >
                  {element.visible ? '👁' : '🚫'}
                </button>
                <button
                  className={`element-control lock ${element.locked ? 'locked' : ''}`}
                  onClick={(e) => handleToggleLock(element, e)}
                  title={element.locked ? 'Unlock' : 'Lock'}
                >
                  {element.locked ? '🔒' : '🔓'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DesignElementsPanel;
