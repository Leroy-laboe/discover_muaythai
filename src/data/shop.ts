import type { GarmentKind } from "@/components/ui/product-rail-gallery";
import { contactLinks } from "@/data/navigation";

/*
 * The DMT shop (/shop), from the client's shop mockup (assets/shop/shop-mockup.png).
 *
 * TODO(content): every product, price, badge and description here is the
 * mockup's placeholder (or made up to fill the rail in the same spirit).
 * Confirm the real range, prices and sizes with DMT before launch. The product
 * photos are cut from the mockup (scripts/extract-shop-art.py) and look
 * AI-generated: replace them with photos of the real merchandise, ideally
 * cut-outs on #f2f2f2 (the cards' grey) or on a transparent ground.
 *
 * The hero rail's garments are the clothing-rail component's demo photographs
 * with the DMT logo printed on (scripts/make-rail-garments.py): stand-ins until
 * DMT photographs its own range on hangers (front, back and side, 645x1000 on a
 * transparent ground, the hanger's hook at the top).
 */

export type ShopCategoryId = "apparel" | "training-gear" | "accessories" | "merchandise";

export interface Product {
  id: string;
  name: string;
  category: ShopCategoryId;
  /** In ringgit. */
  price: number;
  /** The short line under the name ("Lightweight • Breathable • …"). */
  features: string[];
  /** Product photo. Products without one are sold from the hero's clothing rail only. */
  image?: string;
  /** "cutout": the product on the card's grey (fits whole); "photo": a scene that fills the picture. */
  imageStyle?: "cutout" | "photo";
  badge?: "New" | "Popular";
  /** Sizes to choose from in the cart; the first in brackets is preselected. */
  sizes?: string[];
  defaultSize?: string;
  /** For the cart's thumbnail when there is no photo. */
  swatch?: string;
}

const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const GLOVE_SIZES = ["10 oz", "12 oz", "14 oz", "16 oz"];

export const products: Product[] = [
  // --- Featured Merchandise (the mockup's four, in its order) ---------------
  {
    id: "performance-tee",
    name: "DMT Performance T-Shirt",
    category: "apparel",
    price: 89,
    features: ["Lightweight", "Breathable", "Training Ready"],
    image: "/images/shop/product-tee.webp",
    imageStyle: "cutout",
    badge: "New",
    sizes: APPAREL_SIZES,
    defaultSize: "M",
    swatch: "#111214",
  },
  {
    id: "hoodie-black",
    name: "DMT Hoodie",
    category: "apparel",
    price: 159,
    features: ["Comfort Fit", "Everyday Wear"],
    image: "/images/shop/product-hoodie.webp",
    imageStyle: "cutout",
    badge: "Popular",
    sizes: APPAREL_SIZES,
    defaultSize: "M",
    swatch: "#121316",
  },
  {
    id: "boxing-gloves",
    name: "DMT Boxing Gloves",
    category: "training-gear",
    price: 249,
    features: ["Training", "Sparring", "Durable"],
    image: "/images/shop/product-gloves.webp",
    imageStyle: "cutout",
    sizes: GLOVE_SIZES,
    defaultSize: "12 oz",
  },
  {
    id: "training-jersey",
    name: "DMT Training Jersey",
    category: "apparel",
    price: 99,
    features: ["Breathable", "Flexible", "Sport Fit"],
    image: "/images/shop/product-jersey.webp",
    imageStyle: "cutout",
    sizes: APPAREL_SIZES,
    defaultSize: "M",
    swatch: "#141416",
  },
  // --- Cut from the mockup's category photos ---------------------------------------------
  {
    id: "hand-wraps",
    name: "DMT Hand Wraps",
    category: "accessories",
    price: 35,
    features: ["Wrist Support", "Training", "One Pair"],
    image: "/images/shop/product-wraps.webp",
    imageStyle: "photo",
  },
  {
    id: "water-bottle",
    name: "DMT Water Bottle",
    category: "merchandise",
    price: 45,
    features: ["Reusable", "Gym Ready"],
    image: "/images/shop/product-bottle.webp",
    imageStyle: "photo",
  },
  {
    id: "cap",
    name: "DMT Cap",
    category: "merchandise",
    price: 59,
    features: ["Adjustable", "Everyday Wear"],
    image: "/images/shop/product-cap.webp",
    imageStyle: "photo",
  },
  // --- On the hero's rail only -------------------------------------------------
  { id: "classic-tee-white", name: "DMT Classic Tee · Bone", category: "apparel", price: 69, features: ["Soft Cotton", "Everyday Wear"], sizes: APPAREL_SIZES, defaultSize: "M", swatch: "#efebe2" },
  { id: "hoodie-heather", name: "DMT Hoodie · Heather", category: "apparel", price: 159, features: ["Comfort Fit", "Everyday Wear"], sizes: APPAREL_SIZES, defaultSize: "M", swatch: "#a0a5ab" },
  { id: "crewneck-red", name: "DMT Crewneck · Red", category: "apparel", price: 129, features: ["Fleece", "Everyday Wear"], sizes: APPAREL_SIZES, defaultSize: "M", swatch: "#c81624" },
  { id: "coach-polo", name: "DMT Coach Polo · Forest", category: "apparel", price: 99, features: ["Piqué Knit", "Coaching"], sizes: APPAREL_SIZES, defaultSize: "M", swatch: "#185b37" },
  { id: "henley-brick", name: "DMT Henley · Brick", category: "apparel", price: 109, features: ["Slub Cotton", "Long Sleeve"], sizes: APPAREL_SIZES, defaultSize: "M", swatch: "#b05139" },
  { id: "breton", name: "DMT Breton Long Sleeve", category: "apparel", price: 119, features: ["220 gsm", "Long Sleeve"], sizes: APPAREL_SIZES, defaultSize: "M", swatch: "#e4dfd3" },
  { id: "oversized-tee", name: "DMT Oversized Tee · Gold", category: "apparel", price: 79, features: ["Heavy Cotton", "Oversized Fit"], sizes: APPAREL_SIZES, defaultSize: "L", swatch: "#e0a53a" },
];

export const productById = new Map(products.map((p) => [p.id, p]));

/** The products shown under "Featured Merchandise" (those with a photo). */
export const featuredProducts = products.filter((p) => p.image);

export const formatPrice = (ringgit: number) => `RM${ringgit.toLocaleString("en-MY")}`;

// --- Hero ---------------------------------------------------------------------

export const shopHero = {
  title: "The DMT Shop",
  eyebrow: "The DMT Shop · Nine pieces on the rail",
  heading: "Wear the Muaythai spirit, straight off the rail.",
  caption: "Brush along the rail, slide a hanger, lift a piece to see the back.",
  action: { label: "Shop Collection", href: "#featured" },
};

/** A garment on the hero's clothing rail: photographed (public/images/shop/rail), sold as `productId`. */
export interface RailPiece {
  productId: string;
  /** The photos' name: public/images/shop/rail/<photo>-front|back|side.webp. */
  photo: string;
  kind: GarmentKind;
  /** The fabric's colour (the rail's stand-in while a photo loads). */
  color: string;
  description: string;
  details: string[];
}

/** Left to right. Light and dark pieces alternate, as on the component's own rail. */
export const railPieces: RailPiece[] = [
  { productId: "classic-tee-white", photo: "classic-tee", kind: "tee", color: "#efebe2", description: "Heavy bone cotton with the DMT plate printed small on the chest.", details: ["240 gsm", "Regular fit", "Chest print"] },
  { productId: "performance-tee", photo: "performance-tee", kind: "tee", color: "#101214", description: "The black training tee: the Discover Muaythai logo across the chest, a small one at the neck.", details: ["Lightweight", "Breathable", "Front and back print"] },
  { productId: "hoodie-heather", photo: "hoodie-heather", kind: "hoodie", color: "#a0a5ab", description: "Heather fleece hoodie with the logo printed in DMT red.", details: ["400 gsm fleece", "Kangaroo pocket", "Chest print"] },
  { productId: "coach-polo", photo: "coach-polo", kind: "tee", color: "#185b37", description: "Forest piqué polo for the coaches' corner, with a small white logo.", details: ["Piqué knit", "Two-button placket", "Chest print"] },
  { productId: "crewneck-red", photo: "crewneck-red", kind: "knit", color: "#c81624", description: "Fight-night red fleece crewneck with the logo in white.", details: ["400 gsm fleece", "Ribbed trims", "Chest print"] },
  { productId: "breton", photo: "breton", kind: "knit", color: "#e4dfd3", description: "Ink-and-bone Breton stripe with a boat neck and the DMT plate on the chest.", details: ["220 gsm", "Boat neck", "Long sleeve"] },
  { productId: "hoodie-black", photo: "hoodie-black", kind: "hoodie", color: "#28282a", description: "Black fleece hoodie with the Discover Muaythai logo across the chest.", details: ["Comfort fit", "Kangaroo pocket", "Chest print"] },
  { productId: "henley-brick", photo: "henley-brick", kind: "knit", color: "#b05139", description: "Dusty brick henley with a three-button placket and a small white logo.", details: ["Slub cotton", "Three buttons", "Long sleeve"] },
  { productId: "oversized-tee", photo: "oversized-tee", kind: "tee", color: "#e0a53a", description: "Gold oversized tee: a small plate on the front, the big one on the back.", details: ["Heavy cotton", "Oversized fit", "Front and back print"] },
];

/** Each rail piece's front photo, by product (the cart's thumbnail for the pieces without a product photo). */
export const railPhoto = new Map(railPieces.map((r) => [r.productId, `/images/shop/rail/${r.photo}-front.webp`]));

export const railPieceById = new Map(railPieces.map((r) => [r.productId, r]));

/** A product's own page (/shop/<id>): the link in the WhatsApp order message. */
export const productPath = (id: string) => `/shop/${id}`;

/**
 * The product's link-preview picture (1200x630 JPEG, made by scripts/make-shop-previews.py):
 * from its product photo, or else from its rail photo.
 */
export function previewImage(product: Product) {
  if (product.image) return product.image.replace("/images/shop/", "/images/shop/og/").replace(/\.webp$/, ".jpg");
  const piece = railPieceById.get(product.id);
  return piece ? `/images/shop/og/rail-${piece.photo}.jpg` : undefined;
}

// --- Featured Merchandise ---------------------------------------------------

/** The filter pills over Featured Merchandise. */
export const filters: { id: ShopCategoryId | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "apparel", label: "Apparel" },
  { id: "training-gear", label: "Training Gear" },
  { id: "accessories", label: "Accessories" },
  { id: "merchandise", label: "Merchandise" },
];

// --- The strip under the products, the banner, the footer ------------------------

export const promises = [
  { icon: "truck", title: "Support the Mission", text: "Your purchase helps grow\nMuaythai programmes\nand community initiatives." },
  { icon: "shield", title: "Quality & Durability", text: "Gear and apparel made\nfor training and everyday wear." },
  { icon: "leaf", title: "Community Impact", text: "A portion of proceeds\nsupports grassroots and\nyouth development." },
  { icon: "pin", title: "DMT Official", text: "Official Discover Muaythai\nmerchandise and training gear." },
] as const;

export const shopBanner = {
  title: ["Wear the", "Muaythai Spirit"] as const,
  text: "Get your official DMT gear today and be part of the movement.",
  cta: { label: "Shop Now", href: "#featured" },
  image: "/images/shop/banner.webp",
};

export const shopFooter = {
  tagline: "Using Muaythai to build stronger\nindividuals and communities.",
  columns: [
    {
      title: "Explore",
      links: [
        { label: "Home", href: "/" },
        { label: "About DMT", href: "/#about-us" },
        { label: "Programmes", href: "/#programme" },
        { label: "Locations", href: "/#where-we-work" },
        { label: "News", href: "/#news" },
        { label: "Shop", href: "/shop" },
      ],
    },
    {
      title: "Support",
      // TODO(links): no FAQ, delivery or returns pages yet.
      links: [
        { label: "FAQs", href: "#faqs" },
        { label: "Shipping & Delivery", href: "#shipping" },
        { label: "Returns & Exchanges", href: "#returns" },
        { label: "Contact Us", href: "/#contact" },
      ],
    },
    {
      title: "Get Involved",
      links: [
        { label: "Partner With Us", href: "/#partner" },
        { label: "Volunteer", href: "/#get-involved" },
        { label: "Support Our Work", href: "/#get-involved" },
      ],
    },
  ],
  cta: { label: "Get Involved", href: "/#get-involved" },
};

/**
 * Checkout: there is no payment system yet, so the order is sent to DMT on
 * WhatsApp (the site's number, contactLinks.whatsapp) as a pre-written message.
 * TODO(content): that number is still a test number; agree delivery, payment
 * and returns with DMT.
 */
export const checkout = {
  whatsapp: contactLinks.whatsapp.href,
  note: "No payment is taken here: your order goes to DMT on WhatsApp, and they confirm delivery and payment with you.",
};
