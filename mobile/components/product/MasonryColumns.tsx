import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

type MasonryColumnsProps<T> = {
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  columnGap?: number;
  rowGap?: number;
};

const MASONRY_IMAGE_ASPECT_RATIOS = [0.72, 0.98, 1.22, 0.92, 1.12, 0.76] as const;

/**
 * A deliberately visible but balanced tall/medium/compact rhythm. Product
 * artwork is rendered with `contain`, so these frames never stretch or crop it.
 */
export function masonryImageAspectRatio(index: number): number {
  return MASONRY_IMAGE_ASPECT_RATIOS[index % MASONRY_IMAGE_ASPECT_RATIOS.length];
}

/** Short, already-paginated showcases (Home/related items) with independent column heights. */
export function MasonryColumns<T>({
  data,
  keyExtractor,
  renderItem,
  columnGap = 8,
  rowGap = 8,
}: MasonryColumnsProps<T>) {
  const columns: Array<Array<{ item: T; index: number }>> = [[], []];
  data.forEach((item, index) => {
    // Alternate the direction of every pair. A plain odd/even split can put
    // every tall card on one side when the source alternates image formats.
    const positionInPair = index % 2;
    const pair = Math.floor(index / 2);
    const column = pair % 2 === 0 ? positionInPair : 1 - positionInPair;
    columns[column].push({ item, index });
  });
  return (
    <View style={[styles.columns, { columnGap }]}>
      {columns.map((items, columnIndex) => (
        <View key={columnIndex} style={[styles.column, { rowGap }]}>
          {items.map(({ item, index }) => {
            return <View key={keyExtractor(item)} style={styles.item}>{renderItem(item, index)}</View>;
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: "row", alignItems: "flex-start" },
  column: { flex: 1, minWidth: 0 },
  item: { width: "100%" },
});
