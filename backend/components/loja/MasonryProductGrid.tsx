import { Children, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  itemClassName?: string;
  desktopColumns?: 3 | 4 | 5;
};

// Same approved cascade rhythm as native commit dacb3fc (01/12).
export function masonryImageAspectRatio(index: number) {
  return [0.72, 0.98, 1.22, 0.92, 1.12, 0.76][index % 6];
}

/** Native CSS multi-column flow provides true independent masonry columns without JS positioning. */
export default function MasonryProductGrid({
  children,
  className = "",
  itemClassName = "",
  desktopColumns = 4,
}: Props) {
  const desktop = desktopColumns === 3 ? "lg:columns-3" : desktopColumns === 5 ? "xl:columns-5" : "lg:columns-4";
  const items = Children.toArray(children);
  const mobileColumns: ReactNode[][] = [[], []];
  items.forEach((child, index) => {
    const positionInPair = index % 2;
    const pair = Math.floor(index / 2);
    const column = pair % 2 === 0 ? positionInPair : 1 - positionInPair;
    mobileColumns[column].push(child);
  });

  return (
    <>
      <div className={`ka-product-masonry flex items-start gap-[7px] sm:hidden ${className}`}>
        {mobileColumns.map((columnItems, columnIndex) => (
          <div key={columnIndex} className="flex min-w-0 flex-1 flex-col gap-[7px]">
            {columnItems.map((child, itemIndex) => (
              <div key={`${columnIndex}-${itemIndex}`} className={`ka-product-masonry-item w-full ${itemClassName}`}>
                {child}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className={`ka-product-masonry hidden gap-2 sm:block sm:columns-3 ${desktop} ${className}`}>
        {items.map((child, index) => (
          <div key={index} className={`ka-product-masonry-item mb-2 break-inside-avoid ${itemClassName}`}>
            {child}
          </div>
        ))}
      </div>
    </>
  );
}
