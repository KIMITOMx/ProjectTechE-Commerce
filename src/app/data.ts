export type Role = "customer" | "seller" | "transporter";
export type OrderStatus =
  | "CREATED"
  | "PAID"
  | "STORE_RECEIVED"
  | "STORE_PREPARING"
  | "WAITING_PICKUP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "AT_SORTING_CENTER"
  | "LEFT_SORTING_CENTER"
  | "AT_DESTINATION_HUB"
  | "OUT_FOR_DELIVERY"
  | "DELIVERY_FAILED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNING"
  | "RETURNED_TO_STORE";

export type Store = {
  id: string;
  name: string;
  rating: number;
  followers: number;
  description: string;
  verified: boolean;
  phone?: string;
  address?: string;
  businessId?: string;
  banner?: string;
  registrationStatus?: "unregistered" | "pending" | "approved";
};

export type Offer = {
  storeId: string;
  price: number;
  stock: number;
  shipping: number;
  days: number;
  warranty: number;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  brand: string;
  rating: number;
  reviews: number;
  image: string;
  description: string;
  specs: Record<string, string>;
  history: number[];
  offers: Offer[];
  hidden?: boolean;
};

export const stores: Store[] = [
  { id: "jib", name: "JIB", rating: 4.9, followers: 128400, verified: true, description: "สินค้าไอทีครบ จัดส่งไว รับประกันศูนย์ไทย" },
  { id: "advice", name: "Advice", rating: 4.8, followers: 113200, verified: true, description: "ตัวจริงเรื่องไอที พร้อมบริการหลังการขายทั่วประเทศ" },
  { id: "ihavecpu", name: "IHAVECPU", rating: 4.9, followers: 94600, verified: true, description: "ผู้เชี่ยวชาญคอมประกอบและ Gaming PC" },
  { id: "tech-shop", name: "Tech Shop", rating: 4.7, followers: 32800, verified: true, description: "ร้านเทคโนโลยีสำหรับเกมเมอร์และครีเอเตอร์" },
  { id: "banana", name: "Banana IT", rating: 4.8, followers: 157900, verified: true, description: "สมาร์ตดีไวซ์และโน้ตบุ๊กแบรนด์ชั้นนำ" },
];

const photos = [
  "https://images.unsplash.com/photo-1789922129938-f02af2785d19?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1785245566050-8aaa947c74b8?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1785245560617-d1ece651e966?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1621111848501-8d3634f82336?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1753715613373-90b1ea010731?auto=format&fit=crop&w=900&q=85",
];

const catalog: [string, string, string, number][] = [
  ["ASUS Dual GeForce RTX 5070 12GB GDDR7", "GPU", "ASUS", 29990],
  ["MSI GeForce RTX 5070 Gaming Trio OC", "GPU", "MSI", 32900],
  ["Gigabyte Radeon RX 9070 XT Gaming OC", "GPU", "Gigabyte", 29900],
  ["ASUS TUF Gaming GeForce RTX 5060 Ti", "GPU", "ASUS", 18990],
  ["AMD Ryzen 7 9800X3D", "CPU", "AMD", 16900],
  ["AMD Ryzen 5 9600X", "CPU", "AMD", 8990],
  ["Intel Core Ultra 7 265K", "CPU", "Intel", 13900],
  ["Intel Core i5-14600K", "CPU", "Intel", 10900],
  ["Corsair Vengeance DDR5 32GB 6000MHz", "RAM", "Corsair", 3990],
  ["Kingston Fury Beast DDR5 32GB", "RAM", "Kingston", 3590],
  ["G.Skill Trident Z5 RGB DDR5 64GB", "RAM", "G.Skill", 7490],
  ["Samsung 990 PRO NVMe SSD 2TB", "Storage", "Samsung", 6290],
  ["Kingston KC3000 NVMe SSD 2TB", "Storage", "Kingston", 4890],
  ["WD Black SN850X 1TB", "Storage", "WD", 3290],
  ["Samsung T7 Shield Portable SSD 2TB", "Storage", "Samsung", 5990],
  ["ASUS ROG STRIX X870-F GAMING WIFI", "Motherboard", "ASUS", 14900],
  ["MSI MAG B650 TOMAHAWK WIFI", "Motherboard", "MSI", 7990],
  ["Gigabyte Z890 AORUS ELITE WIFI7", "Motherboard", "Gigabyte", 11900],
  ["Corsair RM850x 850W 80+ Gold", "PSU", "Corsair", 5290],
  ["MSI MAG A750GL PCIE5 750W", "PSU", "MSI", 3690],
  ["ASUS ROG Thor 1000W Platinum II", "PSU", "ASUS", 11900],
  ["Corsair 4000D Airflow", "Case", "Corsair", 3290],
  ["NZXT H6 Flow RGB", "Case", "NZXT", 4590],
  ["Lian Li O11 Dynamic EVO", "Case", "Lian Li", 6490],
  ["ASUS ROG Swift OLED PG27AQDM", "Monitor", "ASUS", 29900],
  ["MSI MAG 274QRF QD E2 27-inch", "Monitor", "MSI", 12900],
  ["Gigabyte M27Q X 240Hz", "Monitor", "Gigabyte", 13900],
  ["Samsung Odyssey G6 27-inch", "Monitor", "Samsung", 15900],
  ["ASUS ROG Zephyrus G14 2025", "Laptop", "ASUS", 69990],
  ["MSI Katana 15 HX Gaming Laptop", "Laptop", "MSI", 45990],
  ["Lenovo Legion 5 16IRX9", "Laptop", "Lenovo", 52990],
  ["Acer Nitro V 15 RTX 4060", "Laptop", "Acer", 32990],
  ["Logitech G Pro X Superlight 2", "Gaming Gear", "Logitech", 5290],
  ["Logitech G915 X Lightspeed", "Gaming Gear", "Logitech", 6990],
  ["Razer BlackShark V2 Pro", "Gaming Gear", "Razer", 6490],
  ["SteelSeries Apex Pro TKL", "Gaming Gear", "SteelSeries", 7990],
  ["ASUS ROG Phone 9 Pro", "Phone", "ASUS", 39990],
  ["Samsung Galaxy S25 Ultra", "Phone", "Samsung", 46900],
  ["Google Pixel 9 Pro", "Phone", "Google", 36900],
  ["Apple MacBook Air M4 13-inch", "Laptop", "Apple", 34900],
  ["LG UltraGear OLED 32GS95UE", "Monitor", "LG", 45900],
  ["AMD Ryzen 9 9950X", "CPU", "AMD", 22900],
  ["NVIDIA GeForce RTX 5080 Founders Edition", "GPU", "NVIDIA", 46900],
  ["Kingston Fury Renegade DDR5 48GB", "RAM", "Kingston", 5790],
];

export const products: Product[] = catalog.map(([name, category, brand, base], i) => {
  const count = 2 + (i % 3);
  const offerStores = stores.slice(0, count);
  const offers = offerStores.map((store, j) => ({
    storeId: store.id,
    price: base + j * (390 + (i % 4) * 70),
    stock: 2 + ((i + j * 3) % 17),
    shipping: j === 0 ? 0 : 60 + j * 20,
    days: 1 + j,
    warranty: j % 2 ? 2 : 3,
  }));
  if (i === 0) {
    offers.splice(0, offers.length,
      { storeId: "jib", price: 29990, stock: 8, shipping: 0, days: 1, warranty: 3 },
      { storeId: "advice", price: 30490, stock: 5, shipping: 0, days: 2, warranty: 3 },
      { storeId: "tech-shop", price: 31200, stock: 3, shipping: 80, days: 2, warranty: 3 },
    );
  }
  return {
    id: `p${i + 1}`,
    name, category, brand,
    rating: Number((4.3 + (i % 7) * 0.1).toFixed(1)),
    reviews: 34 + i * 13,
    image: photos[i % photos.length],
    description: `${name} ประสิทธิภาพระดับพรีเมียมสำหรับผู้ใช้ที่ต้องการความเร็ว ความเสถียร และการรับประกันที่มั่นใจได้`,
    specs: { แบรนด์: brand, หมวดหมู่: category === "GPU" ? "GPU (Graphics Cards)" : category, การรับประกัน: "3 ปี", รุ่น: name.split(" ").slice(-2).join(" ") },
    history: [base + 900, base + 500, base + 700, base],
    offers,
  };
});

export const categoryLabels: Record<string, string> = {
  CPU: "CPU", GPU: "GPU (Graphics Cards)", RAM: "RAM", Storage: "Storage",
  Motherboard: "Motherboard", PSU: "PSU", Case: "Case",
  Monitor: "Monitor", Laptop: "Laptop", "Gaming Gear": "Gaming Gear", Phone: "Phone",
};

export const statusLabel: Record<OrderStatus, string> = {
  CREATED: "รอชำระเงิน", PAID: "ชำระเงินแล้ว", STORE_RECEIVED: "ร้านค้ารับออเดอร์",
  STORE_PREPARING: "กำลังเตรียมสินค้า", WAITING_PICKUP: "แพ็กสินค้าเสร็จ รอขนส่งเข้ารับ",
  PICKED_UP: "ขนส่งรับสินค้าแล้ว", IN_TRANSIT: "กำลังขนส่ง",
  AT_SORTING_CENTER: "ถึงศูนย์คัดแยก", LEFT_SORTING_CENTER: "ออกจากศูนย์คัดแยก",
  AT_DESTINATION_HUB: "ถึงศูนย์ปลายทาง", OUT_FOR_DELIVERY: "กำลังนำจ่าย",
  DELIVERY_FAILED: "นำจ่ายไม่สำเร็จ", DELIVERED: "จัดส่งสำเร็จ", CANCELLED: "ยกเลิก",
  RETURNING: "ตีกลับสินค้า", RETURNED_TO_STORE: "ร้านค้าได้รับสินค้าคืน",
};

export const mainOrderFlow: OrderStatus[] = [
  "CREATED", "PAID", "STORE_RECEIVED", "STORE_PREPARING", "WAITING_PICKUP",
  "PICKED_UP", "IN_TRANSIT", "AT_SORTING_CENTER", "LEFT_SORTING_CENTER",
  "AT_DESTINATION_HUB", "OUT_FOR_DELIVERY", "DELIVERED",
];

export const exceptionOrderStatuses: OrderStatus[] = [
  "DELIVERY_FAILED", "RETURNING", "RETURNED_TO_STORE", "CANCELLED",
];

export const statusHints: Partial<Record<OrderStatus, string>> = {
  PAID: "หลังยืนยันยอดชำระ", STORE_RECEIVED: "ภายในไม่กี่ชั่วโมง",
  STORE_PREPARING: "ประมาณ 1 วัน", WAITING_PICKUP: "ประมาณ 1–2 วัน",
  PICKED_UP: "เมื่อขนส่งเข้ารับ", IN_TRANSIT: "ประมาณ 1–2 วัน",
  AT_SORTING_CENTER: "ระหว่างการเดินทาง", LEFT_SORTING_CENTER: "ภายในวันเดียวกัน",
  AT_DESTINATION_HUB: "ก่อนวันนำจ่าย", OUT_FOR_DELIVERY: "ภายในวันจัดส่ง",
  DELIVERED: "เมื่อผู้รับได้รับสินค้า",
};

export const transitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
  CREATED: ["PAID", "CANCELLED"], PAID: ["STORE_RECEIVED"],
  STORE_RECEIVED: ["STORE_PREPARING"], STORE_PREPARING: ["WAITING_PICKUP"],
  WAITING_PICKUP: ["PICKED_UP"], PICKED_UP: ["IN_TRANSIT"],
  IN_TRANSIT: ["AT_SORTING_CENTER", "AT_DESTINATION_HUB"],
  AT_SORTING_CENTER: ["LEFT_SORTING_CENTER"], LEFT_SORTING_CENTER: ["AT_SORTING_CENTER", "AT_DESTINATION_HUB"],
  AT_DESTINATION_HUB: ["OUT_FOR_DELIVERY"], OUT_FOR_DELIVERY: ["DELIVERED", "DELIVERY_FAILED"],
  DELIVERY_FAILED: ["OUT_FOR_DELIVERY", "RETURNING"], RETURNING: ["RETURNED_TO_STORE"],
};

export const money = (value: number) => `฿${value.toLocaleString("th-TH")}`;
export const getStore = (id: string) => stores.find((s) => s.id === id)!;
export const getProduct = (id: string) => products.find((p) => p.id === id)!;
export const lowest = (product: Product) => Math.min(...product.offers.map((o) => o.price));
