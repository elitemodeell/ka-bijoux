const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const productCard = read("components/product/ProductCard.tsx");
const image = read("components/product/ResilientProductImage.tsx");
const columns = read("components/product/MasonryColumns.tsx");
const home = read("app/(tabs)/index.tsx");
const productListing = read("app/produtos/index.tsx");
const search = read("app/(tabs)/busca.tsx");
const favorites = read("app/favoritos/index.tsx");
const details = read("app/produto/[id].tsx");
const android = read("android/gradle.properties");
const packageJson = JSON.parse(read("package.json"));
const appConfig = JSON.parse(read("app.json")).expo;

const bundledNativeModules = JSON.parse(fs.readFileSync(path.join(path.dirname(require.resolve("expo/package.json")), "bundledNativeModules.json"), "utf8"));
assert.equal(packageJson.dependencies["@shopify/flash-list"], bundledNativeModules["@shopify/flash-list"], "FlashList must match the installed Expo SDK's supported version");
for (const [name, source] of [["products", productListing], ["search", search], ["favorites", favorites]]) {
  assert.match(source, /<FlashList[\s\S]*?masonry[\s\S]*?numColumns=\{2\}/, `${name} must use a virtualized two-column masonry list`);
  assert.match(source, /optimizeItemArrangement(?:\s|\/>)/, `${name} must balance measured card heights across both columns`);
  assert.match(source, /imageAspectRatio=\{masonryImageAspectRatio\(index\)\}[\s\S]*?preserveEntireImage/, `${name} must show visibly varied, uncropped card artwork`);
}
assert.match(home, /<MasonryColumns[\s\S]*?section\.products/, "Home showcases must use independent masonry columns");
assert.match(home, /imageAspectRatio=\{masonryImageAspectRatio\(index\)\}[\s\S]*?preserveEntireImage/, "Home cards must use the visible staggered rhythm");
assert.match(details, /<MasonryColumns[\s\S]*?data=\{products\}/, "Related products must use independent masonry columns");
assert.match(columns, /flexDirection: "row"[\s\S]*alignItems: "flex-start"/, "Short showcases must not align product heights");
assert.match(columns, /pair % 2 === 0 \? positionInPair : 1 - positionInPair/, "Short showcases must interleave varied cards across both columns");
assert.match(columns, /\[0\.72, 0\.98, 1\.22, 0\.92, 1\.12, 0\.76\]/, "Masonry cards must have visibly tall, medium and compact frames");
assert.match(productCard, /contentFit="contain"/, "All cards must preserve the complete product artwork");
assert.match(productCard, /onImageDimensions=\{updateImageDimensions\}/, "Photo dimensions must determine the card's natural ratio");
assert.match(productCard, /testID="product-card-payment-row"[\s\S]*?<PixMark[\s\S]*?styles\.floatingCart/, "Price, Pix symbol and cart must share one row");
assert.doesNotMatch(productCard, /floatingCart: \{ position: "absolute"/, "Cart must not overlay product artwork");
assert.match(productCard, /presentationAspectRatio = imageAspectRatioOverride \?\? imageAspectRatio/, "Approved cascade frames must remain staggered after photos load");
assert.match(productCard, /cents: \{ fontSize: 14/, "Prices must have smaller cents");
assert.match(productCard, /color: "#171717"/, "Prices and titles must be black");
assert.ok(!productCard.includes("addButtonText") && !productCard.includes("Comprar agora"), "Product cards must not show the wide buy CTA");
assert.match(image, /cachePolicy=\{privatePhoto \? "memory" : "memory-disk"\}/, "Public photos use the disk cache; protected photos must stay in memory");
assert.match(android, /newArchEnabled=true/, "FlashList v2 requires the app's enabled new architecture");
assert.equal(appConfig.newArchEnabled, true, "New architecture must be explicit for both iOS and Android builds");
const nativeVersionCode = Number(read("android/app/build.gradle").match(/versionCode\s+(\d+)/)?.[1]);
assert.equal(appConfig.android.versionCode, nativeVersionCode, "Expo and the native production bundle must declare the same versionCode");

console.log("Mobile masonry: alturas visivelmente variadas, imagens integrais, favoritos e ação compacta aprovados.");
