import FontAwesome6 from '@expo/vector-icons/FontAwesome6';

/** Pix brand glyph already provided by the installed icon package. No native dependency. */
export function PixMark({ size = 21 }: { size?: number }) {
  return <FontAwesome6 name="pix" iconStyle="brands" size={size} color="#00A99D" accessibilityLabel="Pix" />;
}
