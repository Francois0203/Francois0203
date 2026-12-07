// A pane of glass. variant: nav | panel (both blur what is behind) | card | chip (tint only) | well (pressed in).
// press makes it lift under the pointer and sink when pressed. `as` picks the element.
const Glass = ({ as: Tag = 'div', variant = 'panel', press = false, className = '', children, ...rest }) => (
  <Tag className={[`glass-${variant}`, press ? 'glass-press' : '', className].filter(Boolean).join(' ')} {...rest}>
    {children}
  </Tag>
);

export default Glass;
