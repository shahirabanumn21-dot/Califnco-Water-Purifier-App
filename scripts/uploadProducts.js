const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const serviceAccount = require("./serviceAccountKey.json");

const app = initializeApp({
  credential: cert(serviceAccount),
  projectId: serviceAccount.project_id,
});

const db = getFirestore(app);

const products = [
  // WATER PURIFIERS
  {
    id: "V45jayckvJINnQQgX0VO",
    name: "Kent Grand Plus",
    category: "Purifiers",
    price: 12999,
    description: "RO + UV water purifier for safe drinking water.",
    stock: 20,
  },
  {
    id: "aquaguard-delight",
    name: "Aquaguard Delight",
    category: "Purifiers",
    price: 9999,
    description: "Compact RO water purifier for home use.",
    stock: 15,
  },
  {
    id: "livpure-bolt",
    name: "Livpure Bolt",
    category: "Purifiers",
    price: 8499,
    description: "Modern water purifier with advanced filtration.",
    stock: 12,
  },
  {
    id: "kent-prime",
    name: "Kent Prime",
    category: "Purifiers",
    price: 11499,
    description: "Advanced water purification system.",
    stock: 10,
  },
  {
    id: "aquaguard-aura",
    name: "Aquaguard Aura",
    category: "Purifiers",
    price: 13999,
    description: "RO and UV purification for everyday use.",
    stock: 10,
  },
  {
    id: "pureit-marvella",
    name: "Pureit Marvella",
    category: "Purifiers",
    price: 7999,
    description: "Reliable home water purification system.",
    stock: 14,
  },
  {
    id: "livpure-glitz",
    name: "Livpure Glitz",
    category: "Purifiers",
    price: 9499,
    description: "Stylish water purifier for modern homes.",
    stock: 8,
  },
  {
    id: "kent-grand-star",
    name: "Kent Grand Star",
    category: "Purifiers",
    price: 14999,
    description: "Multi-stage water purification system.",
    stock: 9,
  },
  {
    id: "aqua-ro-uv",
    name: "Aqua RO UV",
    category: "Purifiers",
    price: 6999,
    description: "RO and UV water purification.",
    stock: 18,
  },
  {
    id: "pureit-classic",
    name: "Pureit Classic",
    category: "Purifiers",
    price: 5999,
    description: "Basic water purification for home use.",
    stock: 11,
  },
  {
    id: "kent-elite",
    name: "Kent Elite",
    category: "Purifiers",
    price: 10999,
    description: "Advanced domestic water purifier.",
    stock: 7,
  },
  {
    id: "livpure-smart",
    name: "Livpure Smart",
    category: "Purifiers",
    price: 12499,
    description: "Smart water purification system.",
    stock: 6,
  },

  // WATER DISPENSERS
  {
    id: "hot-cold-dispenser",
    name: "Hot and Cold Dispenser",
    category: "Dispensers",
    price: 4999,
    description: "Hot and cold water dispensing machine.",
    stock: 15,
  },
  {
    id: "table-top-dispenser",
    name: "Table Top Dispenser",
    category: "Dispensers",
    price: 2499,
    description: "Compact tabletop water dispenser.",
    stock: 12,
  },
  {
    id: "floor-standing-dispenser",
    name: "Floor Standing Dispenser",
    category: "Dispensers",
    price: 5999,
    description: "Floor standing water dispenser.",
    stock: 8,
  },
  {
    id: "mini-water-dispenser",
    name: "Mini Water Dispenser",
    category: "Dispensers",
    price: 1999,
    description: "Small water dispenser for home use.",
    stock: 10,
  },
  {
    id: "office-water-dispenser",
    name: "Office Water Dispenser",
    category: "Dispensers",
    price: 6999,
    description: "Water dispenser for office environments.",
    stock: 7,
  },
  {
    id: "bottom-load-dispenser",
    name: "Bottom Load Dispenser",
    category: "Dispensers",
    price: 8999,
    description: "Convenient bottom-loading water dispenser.",
    stock: 5,
  },
  {
    id: "normal-water-dispenser",
    name: "Normal Water Dispenser",
    category: "Dispensers",
    price: 2999,
    description: "Simple room-temperature water dispenser.",
    stock: 10,
  },
  {
    id: "premium-dispenser",
    name: "Premium Water Dispenser",
    category: "Dispensers",
    price: 7499,
    description: "Premium water dispenser for homes and offices.",
    stock: 6,
  },

  // WATER PUMPS
  {
    id: "booster-pump",
    name: "Booster Pump",
    category: "Pumps",
    price: 1299,
    description: "Booster pump for water purifier systems.",
    stock: 25,
  },
  {
    id: "ro-pump-75gpd",
    name: "RO Pump 75 GPD",
    category: "Pumps",
    price: 1899,
    description: "75 GPD reverse osmosis pump.",
    stock: 15,
  },
  {
    id: "ro-pump-100gpd",
    name: "RO Pump 100 GPD",
    category: "Pumps",
    price: 2299,
    description: "100 GPD reverse osmosis pump.",
    stock: 12,
  },
  {
    id: "ro-pump-24v",
    name: "RO Pump 24V",
    category: "Pumps",
    price: 1599,
    description: "24V water purifier pump.",
    stock: 18,
  },
  {
    id: "pressure-pump",
    name: "Pressure Pump",
    category: "Pumps",
    price: 1999,
    description: "Pressure pump for RO systems.",
    stock: 10,
  },
  {
    id: "high-pressure-pump",
    name: "High Pressure Pump",
    category: "Pumps",
    price: 2499,
    description: "High pressure pump for purification systems.",
    stock: 8,
  },
  {
    id: "mini-ro-pump",
    name: "Mini RO Pump",
    category: "Pumps",
    price: 1199,
    description: "Compact pump for RO purifiers.",
    stock: 14,
  },
  {
    id: "heavy-duty-pump",
    name: "Heavy Duty Pump",
    category: "Pumps",
    price: 2799,
    description: "Heavy duty pump for water systems.",
    stock: 5,
  },

  // FILTERS
  {
    id: "sediment-filter",
    name: "Sediment Filter",
    category: "Filters",
    price: 399,
    description: "Removes suspended particles from water.",
    stock: 40,
  },
  {
    id: "carbon-filter",
    name: "Carbon Filter",
    category: "Filters",
    price: 599,
    description: "Activated carbon filter for water purification.",
    stock: 35,
  },
  {
    id: "ro-membrane",
    name: "RO Membrane",
    category: "Filters",
    price: 999,
    description: "RO membrane for water purification systems.",
    stock: 25,
  },
  {
    id: "uf-membrane",
    name: "UF Membrane",
    category: "Filters",
    price: 699,
    description: "UF membrane filter.",
    stock: 20,
  },
  {
    id: "post-carbon-filter",
    name: "Post Carbon Filter",
    category: "Filters",
    price: 449,
    description: "Post carbon filter for better water taste.",
    stock: 30,
  },
  {
    id: "pre-carbon-filter",
    name: "Pre Carbon Filter",
    category: "Filters",
    price: 499,
    description: "Pre carbon filtration cartridge.",
    stock: 30,
  },
  {
    id: "alkaline-filter",
    name: "Alkaline Filter",
    category: "Filters",
    price: 899,
    description: "Alkaline mineral cartridge.",
    stock: 15,
  },
  {
    id: "mineral-filter",
    name: "Mineral Filter",
    category: "Filters",
    price: 799,
    description: "Mineral cartridge for water purifiers.",
    stock: 15,
  },
  {
    id: "inline-filter",
    name: "Inline Filter",
    category: "Filters",
    price: 549,
    description: "Inline replacement filter cartridge.",
    stock: 25,
  },
  {
    id: "spun-filter",
    name: "Spun Filter",
    category: "Filters",
    price: 299,
    description: "Spun sediment filter cartridge.",
    stock: 50,
  },
  {
    id: "copper-filter",
    name: "Copper Filter",
    category: "Filters",
    price: 1099,
    description: "Copper mineral cartridge.",
    stock: 12,
  },
  {
    id: "taste-odor-filter",
    name: "Taste and Odor Filter",
    category: "Filters",
    price: 649,
    description: "Filter cartridge for taste and odor reduction.",
    stock: 20,
  },

  // SPARE PARTS
  {
    id: "water-tap",
    name: "Water Purifier Tap",
    category: "Spare Parts",
    price: 249,
    description: "Replacement tap for water purifiers.",
    stock: 40,
  },
  {
    id: "storage-tank",
    name: "RO Storage Tank",
    category: "Spare Parts",
    price: 1499,
    description: "Storage tank for RO water purifiers.",
    stock: 10,
  },
  {
    id: "smps-power-supply",
    name: "SMPS Power Supply",
    category: "Spare Parts",
    price: 799,
    description: "Power supply unit for water purifiers.",
    stock: 15,
  },
  {
    id: "solenoid-valve",
    name: "Solenoid Valve",
    category: "Spare Parts",
    price: 399,
    description: "Automatic water control valve.",
    stock: 20,
  },
  {
    id: "flow-restrictor",
    name: "Flow Restrictor",
    category: "Spare Parts",
    price: 199,
    description: "Flow restrictor for RO systems.",
    stock: 30,
  },
  {
    id: "float-valve",
    name: "Float Valve",
    category: "Spare Parts",
    price: 249,
    description: "Water level control float valve.",
    stock: 25,
  },
  {
    id: "pressure-switch",
    name: "Pressure Switch",
    category: "Spare Parts",
    price: 349,
    description: "Automatic pressure control switch.",
    stock: 20,
  },
  {
    id: "elbow-connector",
    name: "Elbow Connector",
    category: "Spare Parts",
    price: 49,
    description: "RO pipe elbow connector.",
    stock: 100,
  },
  {
    id: "water-pipe",
    name: "RO Water Pipe",
    category: "Spare Parts",
    price: 99,
    description: "Replacement water pipe for RO systems.",
    stock: 80,
  },
  {
    id: "filter-housing",
    name: "Filter Housing",
    category: "Spare Parts",
    price: 299,
    description: "Replacement housing for purifier filters.",
    stock: 20,
  },
];

async function uploadProducts() {
  const batch = db.batch();
  let added = 0;
  let skipped = 0;

  for (const product of products) {
    const productRef = db.collection("products").doc(product.id);
    const existing = await productRef.get();

    if (existing.exists) {
      console.log("Skipped existing:", product.name);
      skipped++;
    } else {
      batch.set(productRef, {
        ...product,
        createdAt: new Date(),
      });
      added++;
    }
  }

  if (added > 0) {
    await batch.commit();
  }

  console.log("\nProduct upload completed!");
  console.log("Added:", added);
  console.log("Skipped:", skipped);
  console.log("Total catalogue:", products.length);

  await app.delete();
}

uploadProducts().catch(async (error) => {
  console.error("Upload failed:", error);
  await app.delete();
  process.exit(1);
});