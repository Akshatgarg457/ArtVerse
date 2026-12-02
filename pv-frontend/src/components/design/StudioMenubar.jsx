import {
  Menubar,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSubmenuRoot,
  MenubarSubmenuTrigger,
  MenubarTrigger,
} from '../ui/menubar';
import './StudioMenubar.css';

function StudioMenubar(props) {
  const {
    disabled = false,
    saving = false,
    studioView = '2d',
    onViewChange,
    placement = 'front',
    onPlacementChange,
    colorOptions = [],
    selectedColorKey = '',
    onColorSelect,
    onFocusProduct,
    onNewDesign,
    onSave,
    onExport,
    onUndo,
    onRedo,
    onDuplicate,
    onDelete,
    onZoomIn,
    onZoomOut,
    onFitToScreen,
    onAiGenerate,
    onAiOpen,
  } = props;

  return (
    <Menubar className="cm-menubar" modal={false} aria-label="Design studio commands">
      <MenubarMenu>
        <MenubarTrigger className="cm-menubar__trigger">File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={onNewDesign} disabled={disabled}>
            New design
          </MenubarItem>
          <MenubarSeparator />
          <MenubarItem onClick={onSave} disabled={disabled || saving}>
            {saving ? 'Saving…' : 'Save'}
            <MenubarShortcut>
              <kbd>Ctrl</kbd>+<kbd>S</kbd>
            </MenubarShortcut>
          </MenubarItem>
          <MenubarItem onClick={onExport} disabled={disabled || saving}>
            Export print PNG
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger className="cm-menubar__trigger">Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={onUndo} disabled={disabled}>
            Undo
            <MenubarShortcut>
              <kbd>Ctrl</kbd>+<kbd>Z</kbd>
            </MenubarShortcut>
          </MenubarItem>
          <MenubarItem onClick={onRedo} disabled={disabled}>
            Redo
            <MenubarShortcut>
              <kbd>Ctrl</kbd>+<kbd>Y</kbd>
            </MenubarShortcut>
          </MenubarItem>
          <MenubarSeparator />
          <MenubarItem onClick={onDuplicate} disabled={disabled}>
            Duplicate
            <MenubarShortcut>
              <kbd>Ctrl</kbd>+<kbd>D</kbd>
            </MenubarShortcut>
          </MenubarItem>
          <MenubarItem onClick={onDelete} disabled={disabled}>
            Delete
            <MenubarShortcut>
              <kbd>Del</kbd>
            </MenubarShortcut>
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger className="cm-menubar__trigger">View</MenubarTrigger>
        <MenubarContent>
          <MenubarRadioGroup
            value={studioView}
            onValueChange={(value) => onViewChange(value === '3d' ? '3d' : '2d')}
          >
            <MenubarRadioItem value="2d">2D canvas</MenubarRadioItem>
            <MenubarRadioItem value="3d">3D preview</MenubarRadioItem>
          </MenubarRadioGroup>
          <MenubarSeparator />
          <MenubarSubmenuRoot>
            <MenubarSubmenuTrigger>Zoom</MenubarSubmenuTrigger>
            <MenubarContent align="start" sideOffset={-4} alignOffset={-4}>
              <MenubarItem onClick={onZoomIn} disabled={disabled}>
                Zoom in
              </MenubarItem>
              <MenubarItem onClick={onZoomOut} disabled={disabled}>
                Zoom out
              </MenubarItem>
            </MenubarContent>
          </MenubarSubmenuRoot>
          <MenubarItem onClick={onFitToScreen} disabled={disabled}>
            Fit to screen
          </MenubarItem>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger className="cm-menubar__trigger">Product</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={onFocusProduct} disabled={disabled}>
            Product selection…
          </MenubarItem>
          <MenubarSubmenuRoot>
            <MenubarSubmenuTrigger>Color</MenubarSubmenuTrigger>
            <MenubarContent align="start" sideOffset={-4} alignOffset={-4}>
              {colorOptions.length === 0 ? (
                <MenubarItem disabled>No color variants</MenubarItem>
              ) : (
                <MenubarRadioGroup value={selectedColorKey} onValueChange={onColorSelect}>
                  {colorOptions.map((option) => (
                    <MenubarRadioItem key={option.key} value={option.key}>
                      <span
                        className="cm-menubar__swatch"
                        style={option.hex ? { backgroundColor: option.hex } : undefined}
                        aria-hidden="true"
                      />
                      {option.color}
                    </MenubarRadioItem>
                  ))}
                </MenubarRadioGroup>
              )}
            </MenubarContent>
          </MenubarSubmenuRoot>
          <MenubarSeparator />
          <MenubarGroup>
            <MenubarLabel>Print side</MenubarLabel>
            <MenubarRadioGroup
              value={placement}
              onValueChange={(value) => onPlacementChange(value === 'back' ? 'back' : 'front')}
            >
              <MenubarRadioItem value="front">Front</MenubarRadioItem>
              <MenubarRadioItem value="back">Back</MenubarRadioItem>
            </MenubarRadioGroup>
          </MenubarGroup>
        </MenubarContent>
      </MenubarMenu>

      <MenubarMenu>
        <MenubarTrigger className="cm-menubar__trigger">AI Studio</MenubarTrigger>
        <MenubarContent>
          <MenubarItem onClick={onAiGenerate} disabled={disabled || saving}>
            Generate artwork
          </MenubarItem>
          <MenubarItem onClick={onAiOpen}>Open AI generator</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}

export default StudioMenubar;
