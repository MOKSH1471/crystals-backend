import mongoose, { Types } from 'mongoose';
import dotenv from 'dotenv';
import slugify from 'slugify';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI not set in .env');
  process.exit(1);
}

// ── Categories Data ─────────────────────────────────────────────────────────
const categoriesData = [
  {
    name: 'Bracelets',
    slug: 'bracelets',
    description: 'Natural energized crystal bead bracelets for daily wearable healing, protection, and manifestation.',
    sortOrder: 1,
  },
  {
    name: 'Pyrite Frames',
    slug: 'pyrite-frames',
    description: 'Vastu & Vedic sacred wall & altar frames hand-inlaid with natural golden pyrite dust.',
    sortOrder: 2,
  },
  {
    name: 'Pyramids',
    slug: 'pyramids',
    description: 'Energized orgone and crystal pyramids to amplify room prana and neutralize negative EMF waves.',
    sortOrder: 3,
  },
  {
    name: 'Gem Trees',
    slug: 'gem-trees',
    description: 'Handcrafted golden brass wire bonsai trees adorned with genuine natural crystal leaves.',
    sortOrder: 4,
  },
  {
    name: 'Raw Pyrites',
    slug: 'raw-pyrites',
    description: 'Raw, unpolished natural metallic pyrite clusters radiating grounding and prosperity energy.',
    sortOrder: 5,
  },
  {
    name: 'Key Chains',
    slug: 'key-chains',
    description: 'Auspicious engraved gemstone & pyrite keychains for daily protection and good fortune.',
    sortOrder: 6,
  },
  {
    name: 'Anklets',
    slug: 'anklets',
    description: 'Delicate crystal bead anklets for root grounding, stability, and subtle radiance.',
    sortOrder: 7,
  },
];

// ── Products Data (27 SKUs) ──────────────────────────────────────────────────
const productsData = [
  // ── Bracelets (9 SKUs) ──
  {
    name: 'Natural Rose Quartz Healing Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-RQ-001',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 45,
    lowStockThreshold: 5,
    isFeatured: true,
    ratingAverage: 4.9,
    ratingCount: 38,
    shortDescription: 'The Stone of Unconditional Love & Emotional Healing. Opens and aligns the Heart Chakra.',
    description: `Crafted from 100% natural, untreated Madagascar Rose Quartz, this bracelet radiates a gentle, soothing feminine vibration. Rose Quartz dissolves emotional wounds, fears, and resentments, circulating divine loving energy throughout your aura.

### Sacred Guidance & How to Wear
- **Wrist:** Wear on your **left wrist** (the receiving side) to absorb loving vibrations and deepen self-worth.
- **Affirmation:** *"I am open to receiving abundant love, compassion, and peace."*
- **Cleansing:** Recharge under moonlight or place on a Selenite charging plate overnight. Do not submerge in salt water.`,
    tags: ['rose quartz', 'love', 'heart chakra', 'emotional healing', 'relationships', 'peace'],
    attributes: {
      material: 'Natural Rose Quartz Crystals',
      stoneType: 'Rose Quartz (Madagascar)',
      chakra: 'Anahata (Heart Chakra)',
      weight: '28g (approx)',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/rose bracelet.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Natural Rose Quartz Healing Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_rose.png',
        publicId: 'c4u/products/img_1',
        alt: 'Natural Rose Quartz Healing Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Golden Pyrite Money Magnet Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-PY-002',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 32,
    lowStockThreshold: 6,
    isFeatured: true,
    ratingAverage: 5.0,
    ratingCount: 64,
    shortDescription: 'The premier stone of financial abundance, business willpower, and golden manifestation.',
    description: `Known across ancient civilizations as "Fool's Gold," Pyrite is a potent powerhouse for wealth, leadership, and unwavering determination. It stimulates the Solar Plexus chakra, replacing hesitation with decisive action.

### Sacred Guidance & How to Wear
- **Wrist:** Wear on your **right wrist** (the giving/action side) to project confidence, close deals, and manifest financial breakthroughs.
- **Affirmation:** *"Wealth flows to me easily, legitimately, and constantly."*
- **Care:** Keep away from moisture to protect its natural brassy golden luster.`,
    tags: ['pyrite', 'money magnet', 'wealth', 'solar plexus', 'success', 'business'],
    attributes: {
      material: 'Natural Pyrite Beads',
      stoneType: 'Golden Iron Pyrite',
      chakra: 'Manipura (Solar Plexus Chakra)',
      weight: '36g (approx)',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/pyrite bracelet.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Golden Pyrite Money Magnet Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_pyrite.png',
        publicId: 'c4u/products/img_1',
        alt: 'Golden Pyrite Money Magnet Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Natural Amethyst Serenity & Intuition Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-AM-003',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 28,
    lowStockThreshold: 5,
    isFeatured: true,
    ratingAverage: 4.8,
    ratingCount: 29,
    shortDescription: 'Deep purple crystal for mental serenity, stress relief, and Third Eye spiritual awakening.',
    description: `Amethyst is nature's master tranquilizer. It transmutes daily anxieties into calm clarity, shields against psychic clutter, and promotes restorative, deep sleep.

### Sacred Guidance & How to Wear
- **Wrist:** Wear on the left wrist to soothe nervous tension, or place under your pillow before sleep.
- **Affirmation:** *"My mind is clear, calm, and aligned with inner wisdom."*`,
    tags: ['amethyst', 'peace', 'third eye', 'crown chakra', 'sleep', 'stress relief'],
    attributes: {
      material: 'Grade A Natural Amethyst',
      stoneType: 'Amethyst',
      chakra: 'Ajna (Third Eye) & Sahasrara (Crown)',
      weight: '25g (approx)',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/amethyst bracelet.jpg',
        publicId: 'c4u/products/img_0',
        alt: 'Natural Amethyst Serenity Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_amethyst.png',
        publicId: 'c4u/products/img_1',
        alt: 'Natural Amethyst Serenity Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Golden Tiger Eye Courage & Grounding Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-TE-004',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 50,
    lowStockThreshold: 8,
    isFeatured: false,
    ratingAverage: 4.9,
    ratingCount: 22,
    shortDescription: 'Striated golden-brown gemstone for warrior courage, grounding, and evil eye defense.',
    description: `Tiger Eye combines the grounding earth energy with the fiery vitality of the sun. It dispels self-doubt, sharpens focus during critical negotiations, and forms a protective aura against ill intentions.`,
    tags: ['tiger eye', 'courage', 'grounding', 'solar plexus', 'protection'],
    attributes: {
      material: 'Natural Chatoyant Tiger Eye',
      stoneType: 'Tiger Eye',
      chakra: 'Solar Plexus & Root Chakra',
      weight: '30g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/tiger eye.jpg',
        publicId: 'c4u/products/img_0',
        alt: 'Golden Tiger Eye Courage Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_tiger eye.png',
        publicId: 'c4u/products/img_1',
        alt: 'Golden Tiger Eye Courage Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Dhan Yog Prosperity Combination Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-DY-005',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 18,
    lowStockThreshold: 4,
    isFeatured: true,
    ratingAverage: 5.0,
    ratingCount: 47,
    shortDescription: 'Master synergy of Pyrite, Citrine, and Green Aventurine engineered for business breakthrough.',
    description: `An auspicious formulation uniting Pyrite (Wealth magnet), Citrine (Merchant's stone of abundance), and Green Aventurine (Opportunity). Energized through Vedic rituals to dissolve financial obstacles.`,
    tags: ['dhan yog', 'citrine', 'pyrite', 'aventurine', 'wealth', 'business growth'],
    attributes: {
      material: 'Pyrite, Citrine & Green Aventurine',
      stoneType: 'Tri-Stone Synergy',
      chakra: 'Manipura & Anahata',
      weight: '32g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/dhan yog.jpg',
        publicId: 'c4u/products/img_0',
        alt: 'Dhan Yog Prosperity Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_dhan yog.png',
        publicId: 'c4u/products/img_1',
        alt: 'Dhan Yog Prosperity Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Triple Protection Shield Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-TP-006',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 35,
    lowStockThreshold: 5,
    isFeatured: true,
    ratingAverage: 4.9,
    ratingCount: 53,
    shortDescription: 'Hematite, Black Obsidian, and Tiger Eye in a tri-force barrier against all negativity.',
    description: `The definitive energetic armor. Hematite absorbs toxic emotions, Black Obsidian dissolves external psychic attacks, and Tiger Eye radiates active warrior protection.`,
    tags: ['triple protection', 'hematite', 'obsidian', 'tiger eye', 'protection', 'evil eye'],
    attributes: {
      material: 'Hematite, Obsidian, Tiger Eye',
      stoneType: 'Tri-Mineral Armor',
      chakra: 'Muladhara (Root Chakra)',
      weight: '38g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/tripe protectiom.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Triple Protection Shield Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_triple protection.png',
        publicId: 'c4u/products/img_1',
        alt: 'Triple Protection Shield Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Green Aventurine Opportunity & Luck Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-GA-007',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 40,
    lowStockThreshold: 5,
    isFeatured: false,
    ratingAverage: 4.7,
    ratingCount: 19,
    shortDescription: 'The Stone of Opportunity and New Ventures. Aligns conditions so success is inevitable.',
    description: `Green Aventurine is celebrated by crystal healers as the luckiest of all gems. It releases old patterns and opens doors for fruitful new beginnings.`,
    tags: ['green aventurine', 'luck', 'opportunity', 'heart chakra', 'growth'],
    attributes: {
      material: 'Natural Green Aventurine',
      stoneType: 'Green Aventurine',
      chakra: 'Heart Chakra',
      weight: '26g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/green bracelet.jpg',
        publicId: 'c4u/products/img_0',
        alt: 'Green Aventurine Luck Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_green bracelet.png',
        publicId: 'c4u/products/img_1',
        alt: 'Green Aventurine Luck Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Natural Green Jade Harmony Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-GJ-008',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 22,
    lowStockThreshold: 4,
    isFeatured: false,
    ratingAverage: 4.8,
    ratingCount: 15,
    shortDescription: 'Ancient imperial gemstone for longevity, emotional harmony, and serene wealth.',
    description: `Green Jade stabilizes the mind, integrates wisdom with compassion, and invites serene, peaceful abundance into your personal life.`,
    tags: ['green jade', 'jade', 'harmony', 'longevity', 'peace'],
    attributes: {
      material: 'Authentic Burmese Green Jade',
      stoneType: 'Jadeite',
      chakra: 'Heart Chakra',
      weight: '30g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/jade bracelet.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Natural Green Jade Harmony Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_jade.png',
        publicId: 'c4u/products/img_1',
        alt: 'Natural Green Jade Harmony Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Multi-Stone 7 Chakra Balance Bracelet',
    categorySlug: 'bracelets',
    sku: 'BR-7C-009',
    price: 199900, // ₹1,999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 60,
    lowStockThreshold: 10,
    isFeatured: false,
    ratingAverage: 4.9,
    ratingCount: 31,
    shortDescription: '7 sacred gemstones aligning all energy vortexes from Root to Crown for total vitality.',
    description: `Contains Red Jasper, Carnelian, Citrine, Green Aventurine, Turquoise, Lapis Lazuli, and Amethyst with volcanic Lava grounding beads.`,
    tags: ['7 chakra', 'balance', 'energy', 'vitality', 'alignment'],
    attributes: {
      material: '7 Natural Gemstones with Lava Stone',
      stoneType: 'Multi-Gemstone',
      chakra: 'All 7 Chakras (Root to Crown)',
      weight: '24g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/rose bracelet.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Multi-Stone 7 Chakra Balance Bracelet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_rose.png',
        publicId: 'c4u/products/img_1',
        alt: 'Multi-Stone 7 Chakra Balance Bracelet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },

  // ── Pyrite Frames (7 SKUs) ──
  {
    name: 'Seven Running Horses Golden Pyrite Frame',
    categorySlug: 'pyrite-frames',
    sku: 'PF-7H-001',
    price: 399900, // ₹3,999.00
    discountPrice: 249900, // ₹2,499.00
    stock: 14,
    lowStockThreshold: 3,
    isFeatured: true,
    ratingAverage: 5.0,
    ratingCount: 42,
    shortDescription: 'Symbolizes rapid progress, unhindered momentum, and victorious financial growth in Vastu.',
    description: `Hand-inlaid with natural shimmering golden pyrite grains, the Seven Running Horses frame is a celebrated Vastu masterpiece. The number 7 holds auspicious cosmic significance, while horses represent speed, strength, and unwavering forward momentum.

### Vastu Direction & Placement
- **Wall:** Hang on the **North or East wall** of your living room or corporate boardroom.
- **Direction:** Ensure the horses are depicted galloping into the home/office, not towards an exit door.
- **Blessing:** Activates financial liquidity, eliminates career roadblocks, and accelerates success.`,
    tags: ['pyrite frame', 'seven horses', 'vastu', 'wealth', 'gold', 'office decor'],
    attributes: {
      material: 'Real Pyrite Dust Inlay, Antique Gold Teak Finish Frame',
      stoneType: 'Golden Iron Pyrite',
      chakra: 'Solar Plexus (Manipura)',
      weight: '1.2 kg',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/seven horses frame.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Seven Running Horses Golden Pyrite Frame (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_7horses.png',
        publicId: 'c4u/products/img_1',
        alt: 'Seven Running Horses Golden Pyrite Frame (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Sacred Shri Yantra Golden Pyrite Frame',
    categorySlug: 'pyrite-frames',
    sku: 'PF-SY-002',
    price: 349900,
    discountPrice: 219900,
    stock: 19,
    lowStockThreshold: 4,
    isFeatured: true,
    ratingAverage: 5.0,
    ratingCount: 36,
    shortDescription: 'The king of all sacred geometry for divine abundance, spiritual harmony, and peace.',
    description: `The Shri Yantra represents the cosmic union of Shiva and Shakti. Rendered in sparkling golden pyrite dust, this sacred diagram cleanses Vastu doshas and manifests all-round prosperity.`,
    tags: ['shri yantra', 'pyrite frame', 'sacred geometry', 'vastu', 'temple', 'wealth'],
    attributes: {
      material: 'Natural Pyrite Crystals in Gold Accented Wooden Frame',
      stoneType: 'Pyrite',
      chakra: 'Crown & Solar Plexus',
      weight: '950g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/shri yantra frame.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Sacred Shri Yantra Golden Pyrite Frame (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/shri yantra.png',
        publicId: 'c4u/products/img_1',
        alt: 'Sacred Shri Yantra Golden Pyrite Frame (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Gayatri Mantra Golden Pyrite Sacred Frame',
    categorySlug: 'pyrite-frames',
    sku: 'PF-GM-003',
    price: 329900,
    discountPrice: 199900,
    stock: 12,
    lowStockThreshold: 3,
    isFeatured: false,
    ratingAverage: 4.9,
    ratingCount: 18,
    shortDescription: 'The supreme Vedic chant in sparkling pyrite for mental illumination and divine protection.',
    description: `The Gayatri Mantra in Sanskrit embossed in pure golden pyrite. Radiates high-vibrational sattvic energy across study areas, meditation spaces, and homes.`,
    tags: ['gayatri mantra', 'pyrite', 'vedic', 'protection', 'peace'],
    attributes: {
      material: 'Pyrite Dust, Gold Frame with Acrylic Glass',
      stoneType: 'Pyrite',
      chakra: 'Third Eye & Heart',
      weight: '900g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/gayatri.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Gayatri Mantra Golden Pyrite Sacred Frame (Original Specimen)',
        sortOrder: 0,
      }
    ],
  },
  {
    name: 'Vyapar Vriddhi Business Growth Pyrite Frame',
    categorySlug: 'pyrite-frames',
    sku: 'PF-VV-004',
    price: 349900,
    discountPrice: 229900,
    stock: 15,
    lowStockThreshold: 3,
    isFeatured: false,
    ratingAverage: 4.9,
    ratingCount: 27,
    shortDescription: 'Specially engineered for shops, showrooms, and offices to attract footfall and revenue.',
    description: `Combines Vyapar Vriddhi Yantra geometry with natural pyrite crystal granules. Ideal for placement above the cash counter or main entrance of business establishments.`,
    tags: ['vyapar vriddhi', 'business', 'sales', 'pyrite', 'vastu'],
    attributes: {
      material: 'Pyrite with Antique Gold Frame',
      stoneType: 'Pyrite',
      chakra: 'Solar Plexus',
      weight: '950g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/dhan labh frame.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Vyapar Vriddhi Business Growth Pyrite Frame (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_dhan labh.png',
        publicId: 'c4u/products/img_1',
        alt: 'Vyapar Vriddhi Business Growth Pyrite Frame (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },

  {
    name: 'Grand Seven Running Horses Pyrite Statement Frame (25" × 12")',
    categorySlug: 'pyrite-frames',
    sku: 'PF-7H-007',
    price: 899900,
    discountPrice: 549900,
    stock: 5,
    lowStockThreshold: 2,
    isFeatured: true,
    ratingAverage: 5.0,
    ratingCount: 19,
    shortDescription: 'Architectural-scale statement piece for executive boardrooms and luxury villa foyers.',
    description: `Over 1.5 kilograms of high-grade golden pyrite crystals hand-set across a panoramic 25-inch carved wooden canvas. Guaranteed to be the commanding centerpiece of any high-prestige space.`,
    tags: ['large frame', 'seven horses large', 'luxury decor', 'boardroom vastu'],
    attributes: {
      material: 'Premium Dense Pyrite, Solid Teakwood Sculpted Frame',
      stoneType: 'Pyrite',
      chakra: 'Solar Plexus',
      weight: '3.4 kg',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/seven horses frame.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Grand Seven Running Horses Pyrite Frame (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_7horses.png',
        publicId: 'c4u/products/img_1',
        alt: 'Grand Seven Running Horses Pyrite Frame (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },

  // ── Pyramids (1 SKU) ──
  {
    name: 'Energized Shri Yantra Orgone Healing Pyramid',
    categorySlug: 'pyramids',
    sku: 'PY-SY-001',
    price: 99900, // ₹999.00 (dashed)
    discountPrice: 59900, // ₹599.00 (now)
    stock: 25,
    lowStockThreshold: 5,
    isFeatured: true,
    ratingAverage: 4.9,
    ratingCount: 41,
    shortDescription: 'Multilayer orgonite with copper coil, pyrite chips, and golden Shri Yantra apex.',
    description: `Orgone pyramids convert stagnant negative energy (DOR) into vibrant positive life force (POR). Features pure copper vortex wire, natural crystal chips, and a precision-cast sacred geometry apex.`,
    tags: ['pyramid', 'orgone pyramid', 'shri yantra', 'emf protection', 'meditation'],
    attributes: {
      material: 'Resin, Copper Spiral, Pyrite & Amethyst Chips, Shri Yantra',
      stoneType: 'Multi-Mineral Orgonite',
      chakra: 'Crown & All Chakras',
      weight: '350g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/pyramid.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Energized Shri Yantra Orgone Healing Pyramid (Single Authentic Specimen)',
        sortOrder: 0,
      }
    ],
  },

  // ── Gem Trees (1 SKU) ──
  {
    name: '300-Bead 7 Chakra Golden Wire Gem Tree',
    categorySlug: 'gem-trees',
    sku: 'GT-7C-001',
    price: 219900,
    discountPrice: 129900,
    stock: 30,
    lowStockThreshold: 6,
    isFeatured: true,
    ratingAverage: 4.9,
    ratingCount: 52,
    shortDescription: 'Handmade abundance bonsai with 300 natural gemstone leaves on flexible golden brass branches.',
    description: `A traditional feng shui & vastu wish tree. Featuring Red Jasper, Carnelian, Citrine, Green Aventurine, Turquoise, Sodalite, and Amethyst branches mounted on a natural crystal base.`,
    tags: ['gem tree', '7 chakra tree', 'bonsai', 'feng shui', 'vastu tree'],
    attributes: {
      material: 'Natural Gemstone Beads, Brass Wire, Quartz Base',
      stoneType: '7 Chakra Gemstones',
      chakra: 'All 7 Chakras',
      weight: '450g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/gem tree.jpeg',
        publicId: 'c4u/products/img_0',
        alt: '300-Bead 7 Chakra Golden Wire Gem Tree (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_gemstone.png',
        publicId: 'c4u/products/img_1',
        alt: '300-Bead 7 Chakra Golden Wire Gem Tree (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },

  // ── Raw Pyrites (1 SKU) ──
  {
    name: 'Natural Rough Pyrite Golden Mineral Cluster (Chunk)',
    categorySlug: 'raw-pyrites',
    sku: 'RP-CK-001',
    price: 159900,
    discountPrice: 89900,
    stock: 20,
    lowStockThreshold: 4,
    isFeatured: true,
    ratingAverage: 4.8,
    ratingCount: 35,
    shortDescription: 'Uncut cubic brassy golden pyrite rock specimen straight from authentic high-grade mines.',
    description: `Raw, unpolished natural pyrite cluster with stunning cubic formations. Radiates potent grounding and golden wealth vibration for your work desk or wealth altar.`,
    tags: ['raw pyrite', 'pyrite chunk', 'mineral specimen', 'wealth', 'altar stone'],
    attributes: {
      material: '100% Raw Unpolished Iron Pyrite',
      stoneType: 'Pyrite',
      chakra: 'Solar Plexus & Root',
      weight: '250g - 350g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/pyrite bracelet.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Natural Rough Pyrite Golden Mineral Cluster (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_pyrite.png',
        publicId: 'c4u/products/img_1',
        alt: 'Natural Rough Pyrite Golden Mineral Cluster (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },

  // ── Key Chains (5 SKUs) ──
  {
    name: 'Lord Ganesha Auspicious Pyrite Keychain',
    categorySlug: 'key-chains',
    sku: 'KC-GN-001',
    price: 49900, // ₹499.00 (dashed)
    discountPrice: 29900, // ₹299.00 (now)
    stock: 45,
    lowStockThreshold: 8,
    isFeatured: false,
    ratingAverage: 4.9,
    ratingCount: 21,
    shortDescription: 'Lord of Obstacle Removal & Auspicious Beginnings engraved in golden pyrite.',
    description: `Carry the divine blessings of Vighnaharta Ganesha everywhere you go. Hand-carved pyrite pendant with reinforced brass ring for your car, bike, or home keys.`,
    tags: ['ganesh keychain', 'pyrite keychain', 'protection', 'daily charm'],
    attributes: {
      material: 'Polished Pyrite with Heavy Brass Hardware',
      stoneType: 'Pyrite',
      chakra: 'Root & Solar Plexus',
      weight: '35g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/ganesh ji keychain.png',
        publicId: 'c4u/products/img_0',
        alt: 'Lord Ganesha Auspicious Pyrite Keychain (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_ganesh ji keychain.png',
        publicId: 'c4u/products/img_1',
        alt: 'Lord Ganesha Auspicious Pyrite Keychain (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Goddess Lakshmi Prosperity Pyrite Keychain',
    categorySlug: 'key-chains',
    sku: 'KC-LK-002',
    price: 49900, // ₹499.00 (dashed)
    discountPrice: 29900, // ₹299.00 (now)
    stock: 40,
    lowStockThreshold: 8,
    isFeatured: false,
    ratingAverage: 4.8,
    ratingCount: 19,
    shortDescription: 'Goddess of Wealth & Grace on a polished golden pyrite medallion.',
    description: `A pocket talisman attracting unexpected financial prosperity and auspiciousness throughout your daily routine.`,
    tags: ['lakshmi keychain', 'pyrite', 'wealth talisman'],
    attributes: {
      material: 'Pyrite & Brass Alloy',
      stoneType: 'Pyrite',
      chakra: 'Solar Plexus',
      weight: '35g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/lakshmi ji keychain.png',
        publicId: 'c4u/products/img_0',
        alt: 'Goddess Lakshmi Prosperity Pyrite Keychain (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_lakshmi ji keychain.png',
        publicId: 'c4u/products/img_1',
        alt: 'Goddess Lakshmi Prosperity Pyrite Keychain (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Lord Hanuman Courage & Defense Pyrite Keychain',
    categorySlug: 'key-chains',
    sku: 'KC-HN-003',
    price: 49900, // ₹499.00 (dashed)
    discountPrice: 29900, // ₹299.00 (now)
    stock: 35,
    lowStockThreshold: 8,
    isFeatured: false,
    ratingAverage: 5.0,
    ratingCount: 26,
    shortDescription: 'Sankat Mochan Hanuman engraving in pyrite for supreme physical & spiritual protection.',
    description: `Banishes fears, protects travelers on highways, and dispels malevolent energies.`,
    tags: ['hanuman keychain', 'protection', 'courage', 'pyrite'],
    attributes: {
      material: 'Pyrite & Brass Hardware',
      stoneType: 'Pyrite',
      chakra: 'Root & Solar Plexus',
      weight: '35g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/hanuman ji keychain.png',
        publicId: 'c4u/products/img_0',
        alt: 'Lord Hanuman Courage & Defense Pyrite Keychain (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_hanuman ji keychain.png',
        publicId: 'c4u/products/img_1',
        alt: 'Lord Hanuman Courage & Defense Pyrite Keychain (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Sacred Om Cosmic Vibration Keychain',
    categorySlug: 'key-chains',
    sku: 'KC-OM-004',
    price: 49900, // ₹499.00 (dashed)
    discountPrice: 29900, // ₹299.00 (now)
    stock: 50,
    lowStockThreshold: 10,
    isFeatured: false,
    ratingAverage: 4.7,
    ratingCount: 16,
    shortDescription: 'The primordial sound of the universe engraved in shining natural stone.',
    description: `Brings inner peace, mindfulness, and alignment whenever you touch your keys.`,
    tags: ['om keychain', 'om', 'peace', 'spiritual charm'],
    attributes: {
      material: 'Engraved Pyrite / Gemstone',
      stoneType: 'Pyrite',
      chakra: 'Crown & Third Eye',
      weight: '30g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/om keychain.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Sacred Om Cosmic Vibration Keychain (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_om.png',
        publicId: 'c4u/products/img_1',
        alt: 'Sacred Om Cosmic Vibration Keychain (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
  {
    name: 'Shri Yantra Cosmic Wealth Magnet Keychain',
    categorySlug: 'key-chains',
    sku: 'KC-SY-005',
    price: 49900, // ₹499.00 (dashed)
    discountPrice: 29900, // ₹299.00 (now)
    stock: 42,
    lowStockThreshold: 8,
    isFeatured: false,
    ratingAverage: 4.9,
    ratingCount: 23,
    shortDescription: 'Precision etched Shri Yantra on golden pyrite for on-the-move abundance.',
    description: `Transforms your key bundle into an energetic point of light, radiating divine wealth energy.`,
    tags: ['shri yantra keychain', 'pyrite', 'wealth magnet'],
    attributes: {
      material: 'Pyrite & Antique Brass',
      stoneType: 'Pyrite',
      chakra: 'Solar Plexus',
      weight: '35g',
      adjustable: false,
    },
    images: [
      {
        url: '/images/original/shri yantra keychain.jpg',
        publicId: 'c4u/products/img_0',
        alt: 'Shri Yantra Cosmic Wealth Magnet Keychain (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_shri yantra keychain.png',
        publicId: 'c4u/products/img_1',
        alt: 'Shri Yantra Cosmic Wealth Magnet Keychain (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },

  // ── Anklets (1 SKU) ──
  {
    name: 'Natural Faceted Black Spinel & Pyrite Energy Anklet',
    categorySlug: 'anklets',
    sku: 'AK-PY-001',
    price: 149900, // ₹1,499.00 (dashed)
    discountPrice: 79900, // ₹799.00 (now)
    stock: 25,
    lowStockThreshold: 5,
    isFeatured: false,
    ratingAverage: 4.8,
    ratingCount: 17,
    shortDescription: 'Micro-faceted natural black gemstone beads with adjustable silver chain for grounding and energy shielding.',
    description: `Connect directly to grounding Earth energy with every step. Micro-faceted natural black crystal and golden mineral beads dispel fatigue, block negative energies, and maintain steady root chakra stability.`,
    tags: ['anklet', 'black spinel', 'pyrite anklet', 'grounding', 'delicate jewellery'],
    attributes: {
      material: 'Micro-Faceted Gemstone Beads, Silver Clasp & Extender',
      stoneType: 'Black Spinel & Pyrite',
      chakra: 'Muladhara (Root Chakra)',
      weight: '16g',
      adjustable: true,
    },
    images: [
      {
        url: '/images/original/anklet.jpeg',
        publicId: 'c4u/products/img_0',
        alt: 'Natural Faceted Black Spinel & Pyrite Energy Anklet (Original Specimen)',
        sortOrder: 0,
      },
      {
        url: '/images/gemini/Gemini_Generated_Image_black spinel bracelet.png',
        publicId: 'c4u/products/img_1',
        alt: 'Natural Faceted Black Spinel & Pyrite Energy Anklet (Consecrated Perspective)',
        sortOrder: 1,
      }
    ],
  },
];

// ── Coupons Data ─────────────────────────────────────────────────────────────
const couponsData = [
  {
    code: 'WELCOME10',
    type: 'percentage',
    value: 10,
    minOrderValue: 50000, // min ₹500
    maxDiscountAmount: 30000, // max ₹300 off
    usageLimit: 1000,
    usageLimitPerUser: 1,
    usedCount: 0,
    isActive: true,
  },
  {
    code: 'CRYSTAL500',
    type: 'flat',
    value: 50000, // ₹500 off
    minOrderValue: 200000, // min ₹2,000
    usageLimit: 500,
    usageLimitPerUser: 1,
    usedCount: 0,
    isActive: true,
  },
  {
    code: 'PROSPERITY20',
    type: 'percentage',
    value: 20,
    minOrderValue: 300000, // min ₹3,000
    maxDiscountAmount: 100000, // max ₹1,000 off
    usageLimit: 200,
    usageLimitPerUser: 1,
    usedCount: 0,
    isActive: true,
  },
];

// ── Seed Runner ──────────────────────────────────────────────────────────────
async function runSeed() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI!);
    console.log(`✅ Connected to MongoDB (${mongoose.connection.name})`);

    const db = mongoose.connection.db;
    if (!db) throw new Error('No DB handle');

    const categoriesCol = db.collection('categories');
    const productsCol = db.collection('products');
    const couponsCol = db.collection('coupons');

    // 1. Seed Categories
    console.log('Seeding categories...');
    const categoryMap = new Map<string, Types.ObjectId>();

    for (const cat of categoriesData) {
      let existing = await categoriesCol.findOne({ slug: cat.slug });
      let catId: Types.ObjectId;
      if (existing) {
        catId = existing._id as Types.ObjectId;
        await categoriesCol.updateOne(
          { _id: catId },
          {
            $set: {
              name: cat.name,
              description: cat.description,
              sortOrder: cat.sortOrder,
              isActive: true,
              updatedAt: new Date(),
            },
          }
        );
        console.log(`  Updated category: ${cat.name}`);
      } else {
        catId = new Types.ObjectId();
        await categoriesCol.insertOne({
          _id: catId,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          isActive: true,
          sortOrder: cat.sortOrder,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        console.log(`  Created category: ${cat.name}`);
      }
      categoryMap.set(cat.slug, catId);
    }

    // 2. Seed Products
    console.log('\nSeeding 27 Products...');
    for (const prod of productsData) {
      const catId = categoryMap.get(prod.categorySlug);
      if (!catId) {
        console.warn(`  Warning: Category slug ${prod.categorySlug} not found for ${prod.name}`);
        continue;
      }

      const slug = slugify(prod.name, { lower: true, strict: true });
      const discountPercent = prod.discountPrice
        ? Math.round(((prod.price - prod.discountPrice) / prod.price) * 100)
        : undefined;

      const productDoc = {
        name: prod.name,
        slug,
        description: prod.description,
        shortDescription: prod.shortDescription,
        categoryIds: [catId],
        sku: prod.sku,
        price: prod.price,
        discountPrice: prod.discountPrice,
        discountPercent,
        currency: 'INR',
        stock: prod.stock,
        lowStockThreshold: prod.lowStockThreshold,
        images: prod.images.map((img) => ({
          _id: new Types.ObjectId(),
          url: img.url,
          publicId: img.publicId,
          alt: img.alt,
          sortOrder: img.sortOrder,
        })),
        tags: prod.tags,
        attributes: prod.attributes,
        ratingAverage: prod.ratingAverage,
        ratingCount: prod.ratingCount,
        isActive: true,
        isDeleted: false,
        isFeatured: prod.isFeatured,
        updatedAt: new Date(),
      };

      const existing = await productsCol.findOne({ sku: prod.sku });
      if (existing) {
        await productsCol.updateOne({ _id: existing._id }, { $set: productDoc });
        console.log(`  Updated product [${prod.sku}]: ${prod.name}`);
      } else {
        await productsCol.insertOne({
          _id: new Types.ObjectId(),
          ...productDoc,
          createdAt: new Date(),
        });
        console.log(`  Created product [${prod.sku}]: ${prod.name}`);
      }
    }

    // 3. Seed Coupons
    console.log('\nSeeding Coupons...');
    for (const coup of couponsData) {
      const existing = await couponsCol.findOne({ code: coup.code });
      if (existing) {
        await couponsCol.updateOne(
          { _id: existing._id },
          { $set: { ...coup, updatedAt: new Date() } }
        );
        console.log(`  Updated coupon: ${coup.code}`);
      } else {
        await couponsCol.insertOne({
          _id: new Types.ObjectId(),
          ...coup,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        console.log(`  Created coupon: ${coup.code}`);
      }
    }

    console.log('\n✨ Database seeding completed successfully!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

void runSeed();
