import { useState, useRef } from 'react';
import { FabricImage } from 'fabric';
import './AIDesignGenerator.css';

function AIDesignGenerator({ canvas, onDesignGenerated }) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedImageUrl, setGeneratedImageUrl] = useState(null);
  const [useLocalDemo, setUseLocalDemo] = useState(true);
  const fileInputRef = useRef(null);

  // Demo images for testing without API key
  const demoImages = [
    {
      url: 'https://via.placeholder.com/400x400?text=Geometric+Pattern',
      label: 'Geometric Pattern',
    },
    {
      url: 'https://via.placeholder.com/400x400?text=Abstract+Art',
      label: 'Abstract Art',
    },
    {
      url: 'https://via.placeholder.com/400x400?text=Nature+Design',
      label: 'Nature Design',
    },
    {
      url: 'https://via.placeholder.com/400x400?text=Modern+Pattern',
      label: 'Modern Pattern',
    },
  ];

  const generateDesign = async () => {
    if (!prompt.trim()) {
      setError('Please describe your design');
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedImageUrl(null);

    try {
      // For demonstration, use a placeholder service
      // In production, replace with actual AI service (Hugging Face, OpenAI, etc.)
      // Enhanced prompt for AI: `High quality design for product customization: ${prompt}. Professional, modern style, suitable for t-shirt print or merchandise design.`

      // Using placeholder image service with description
      const placeholderUrl = `https://via.placeholder.com/400x400?text=${encodeURIComponent(
        prompt.substring(0, 30)
      )}`;

      // Simulate generation delay
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setGeneratedImageUrl(placeholderUrl);
      setError('');
    } catch (err) {
      setError('Failed to generate design. Please try again.');
      console.error('AI generation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const addGeneratedDesignToCanvas = async () => {
    if (!generatedImageUrl || !canvas) return;

    try {
      setLoading(true);
      const image = await FabricImage.fromURL(generatedImageUrl, {
        crossOrigin: 'anonymous',
      });
      image.scale(0.6);
      image.set({ left: 150, top: 150 });
      canvas.add(image);
      canvas.setActiveObject(image);
      canvas.requestRenderAll();

      if (onDesignGenerated) onDesignGenerated(image);

      setGeneratedImageUrl(null);
      setPrompt('');
    } catch (err) {
      setError('Failed to add design to canvas');
      console.error('Canvas error:', err);
    } finally {
      setLoading(false);
    }
  };

  const useDemo = async () => {
    const randomDemo = demoImages[Math.floor(Math.random() * demoImages.length)];
    setGeneratedImageUrl(randomDemo.url);
    setPrompt(randomDemo.label);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !canvas) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const image = await FabricImage.fromURL(event.target.result);
        image.scale(0.5);
        image.set({ left: 100, top: 100 });
        canvas.add(image);
        canvas.requestRenderAll();
      } catch (err) {
        setError('Failed to load the selected image.');
        console.error('Canvas image loading error:', err);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="ai-design-generator">
      <div className="ai-header">
        <h3>🤖 AI Design Studio</h3>
        <p>Describe your design and let AI create it</p>
      </div>

      {/* Mode Toggle */}
      <div className="ai-mode-toggle">
        <button
          className={`mode-btn ${useLocalDemo ? 'active' : ''}`}
          onClick={() => setUseLocalDemo(true)}
        >
          Demo Mode
        </button>
        <button
          className={`mode-btn ${!useLocalDemo ? 'active' : ''}`}
          onClick={() => setUseLocalDemo(false)}
        >
          Custom Upload
        </button>
      </div>

      {useLocalDemo ? (
        <div className="ai-section">
          {/* Prompt Input */}
          <div className="ai-input-group">
            <textarea
              className="ai-textarea"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your design... (e.g., 'A geometric blue and gold pattern with abstract shapes')"
              rows={3}
            />
          </div>

          {/* Error Message */}
          {error && <div className="ai-error">{error}</div>}

          {/* Generated Image Preview */}
          {generatedImageUrl && (
            <div className="ai-preview">
              <img src={generatedImageUrl} alt="Generated design" />
              <div className="preview-actions">
                <button
                  className="ai-btn primary"
                  onClick={addGeneratedDesignToCanvas}
                  disabled={loading}
                >
                  {loading ? 'Adding...' : 'Add to Canvas'}
                </button>
                <button
                  className="ai-btn secondary"
                  onClick={() => setGeneratedImageUrl(null)}
                  disabled={loading}
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="ai-actions">
            <button
              className="ai-btn primary full"
              onClick={generateDesign}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-mini"></span>
                  Generating...
                </>
              ) : (
                '✨ Generate Design'
              )}
            </button>
            <button
              className="ai-btn secondary full"
              onClick={useDemo}
              disabled={loading}
            >
              🎲 Use Demo Design
            </button>
          </div>

          {/* Demo Templates */}
          <div className="ai-templates">
            <p className="templates-label">Quick Templates:</p>
            <div className="templates-grid">
              {demoImages.map((demo, idx) => (
                <button
                  key={idx}
                  className="template-btn"
                  onClick={() => {
                    setGeneratedImageUrl(demo.url);
                    setPrompt(demo.label);
                  }}
                  title={demo.label}
                >
                  <img src={demo.url} alt={demo.label} />
                  <span>{demo.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="ai-note">
            <p>
              💡 <strong>Tip:</strong> Be specific with colors, patterns, and style. The more details you
              provide, the better the result!
            </p>
          </div>
        </div>
      ) : (
        <div className="ai-section">
          <div className="ai-input-group">
            <label className="file-upload-label">
              📁 Upload Custom Image
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: 'none' }}
              />
            </label>
            <p className="help-text">Or click above to select an image from your device</p>
          </div>

          <button
            className="ai-btn secondary full"
            onClick={() => fileInputRef.current?.click()}
          >
            Choose File
          </button>

          <button
            className="ai-btn primary full"
            onClick={() => setUseLocalDemo(true)}
          >
            ← Back to AI Generation
          </button>
        </div>
      )}
    </div>
  );
}

export default AIDesignGenerator;
