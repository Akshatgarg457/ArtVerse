import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { Menubar as MenubarPrimitive } from '@base-ui/react/menubar';

const Menubar = MenubarPrimitive;
const MenubarMenu = MenuPrimitive.Root;
const MenubarTrigger = MenuPrimitive.Trigger;
const MenubarGroup = MenuPrimitive.Group;
const MenubarRadioGroup = MenuPrimitive.RadioGroup;

function MenubarContent({ align = 'start', sideOffset = 6, alignOffset = -4, ...props }) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="cm-menubar__positioner"
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <MenuPrimitive.Popup className="cm-menubar__popup" {...props} />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

function MenubarItem({ className = '', ...props }) {
  return <MenuPrimitive.Item className={`cm-menubar__item ${className}`.trim()} {...props} />;
}

function MenubarRadioItem({ className = '', children, closeOnClick = true, ...props }) {
  return (
    <MenuPrimitive.RadioItem
      className={`cm-menubar__item cm-menubar__radio-item ${className}`.trim()}
      closeOnClick={closeOnClick}
      {...props}
    >
      <span className="cm-menubar__radio-mark" aria-hidden="true" />
      {children}
    </MenuPrimitive.RadioItem>
  );
}

function MenubarSubmenuRoot(props) {
  return <MenuPrimitive.SubmenuRoot {...props} />;
}

function MenubarSubmenuTrigger({ className = '', children, ...props }) {
  return (
    <MenuPrimitive.SubmenuTrigger
      className={`cm-menubar__item cm-menubar__submenu-trigger ${className}`.trim()}
      {...props}
    >
      {children}
      <svg
        className="cm-menubar__submenu-arrow"
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </MenuPrimitive.SubmenuTrigger>
  );
}

function MenubarSeparator(props) {
  return <MenuPrimitive.Separator className="cm-menubar__separator" {...props} />;
}

function MenubarLabel({ className = '', ...props }) {
  return (
    <MenuPrimitive.GroupLabel className={`cm-menubar__label ${className}`.trim()} {...props} />
  );
}

function MenubarShortcut(props) {
  return <span className="cm-menubar__shortcut" {...props} />;
}

export {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarGroup,
  MenubarLabel,
  MenubarItem,
  MenubarShortcut,
  MenubarSeparator,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSubmenuRoot,
  MenubarSubmenuTrigger,
};
