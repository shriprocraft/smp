/*
  PORTFOLIO — add real SMP INNOVATIONS work here.

  1. Export each image as WebP (about 1200px wide, under 200 KB) with a descriptive
     filename, e.g. images/portfolio/textile-brand-logo-design-coimbatore.webp
  2. Add an entry below. `category` must be one of:
     "Graphic Design", "Branding", "Printing", "Product Photography",
     "Video Editing", "E-commerce Creatives", "Photo Restoration"
  3. `title` and `description` are optional. `alt` is required: describe what the image shows.

  Example:
  {
    category: "Branding",
    image: "images/portfolio/textile-brand-logo-design-coimbatore.webp",
    alt: "Logo and business card design for a textile showroom",
    title: "Showroom brand identity",
    description: "Logo, business cards and signage."
  },

  Never add client names, logos or projects without the client's permission.
  While a category has no entries, the page shows an invitation to request samples
  on WhatsApp instead of an empty space.
*/
/*
  The six entries below use AI-generated category visuals (images/generated/portfolio-*),
  showing the style of work in each category. They name no clients. Replace or add
  real project work (with client permission) whenever it is available.
  `base` = path prefix of responsive files: {base}-768/-1280 .avif/.webp
  `category` may be a string or an array (an item can appear under several filters).
*/
window.SMP_PORTFOLIO = [
  {
    category: ["Graphic Design", "Branding"],
    base: "images/generated/portfolio-graphic-design",
    alt: "Brand identity stationery set — business cards, letterhead, envelope and notebook with a red geometric mark on a stone plinth",
    title: "Brand identity systems",
    description: "Logo, stationery and brand assets built around one consistent mark."
  },
  {
    category: "Printing",
    base: "images/generated/portfolio-printing",
    alt: "Printed catalogue, tri-fold brochure, flyers, poster roll and printed tote bag arranged on stone podiums",
    title: "Catalogues & promotional print",
    description: "Catalogues, brochures, flyers, posters and branded merchandise."
  },
  {
    category: "Product Photography",
    base: "images/generated/portfolio-product-photography",
    alt: "Luxury glass perfume bottle with a red cap on a travertine podium with dramatic warm lighting",
    title: "Commercial product photography",
    description: "Hero product shots with controlled lighting and premium styling."
  },
  {
    category: "Video Editing",
    base: "images/generated/portfolio-video-editing",
    alt: "Cinema camera on a slider filming a wristwatch on a dark plinth during a product video shoot",
    title: "Product & promotional videos",
    description: "Cinematic product films, ads and short-form social edits."
  },
  {
    category: "E-commerce Creatives",
    base: "images/generated/portfolio-ecommerce",
    alt: "Pair of white leather sneakers with red heel details on a pure white background, marketplace-ready product image",
    title: "Marketplace-ready product images",
    description: "Clean white-background images for Amazon, Flipkart and online stores."
  },
  {
    category: "Photo Restoration",
    base: "images/generated/portfolio-photo-restoration",
    alt: "Restored and gently colourised vintage wedding portrait in a wooden frame on a sideboard beside an old photo album",
    title: "Restored family memories",
    description: "Faded and damaged photographs repaired, enhanced and colourised."
  }
];

window.SMP_PORTFOLIO_CATEGORIES = [
  { name: "Graphic Design", blurb: "Posters, brochures, social media creatives and promotional graphics." },
  { name: "Branding", blurb: "Logos, brand identities, stationery and packaging." },
  { name: "Printing", blurb: "Business cards, brochures, catalogues, flyers and posters." },
  { name: "Product Photography", blurb: "White background, catalogue and commercial product images." },
  { name: "Video Editing", blurb: "Promotional videos, reels, product and event edits." },
  { name: "E-commerce Creatives", blurb: "Amazon and Flipkart listing images, banners and catalogues." },
  { name: "Photo Restoration", blurb: "Repaired, enhanced and colorized family photographs." }
];
