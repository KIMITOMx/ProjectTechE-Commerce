import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  getProduct as getSeedProduct, Offer, OrderStatus, Product, products as seedProducts,
  mainOrderFlow, Role, Store as Shop, stores as seedStores, transitions,
} from "./data";

export type User = { email: string; name: string; role: Role };
export type CartItem = { productId: string; storeId: string; quantity: number; selected: boolean };
export type StatusEvent = {
  status: OrderStatus; timestamp: string; actor: Role; note: string; location?: string;
};
export type Order = {
  id: string; userEmail: string; customerName: string; storeId: string; items: CartItem[];
  total: number; status: OrderStatus; history: StatusEvent[]; tracking?: string;
  transporter?: string; address: string; createdAt: string; eta?: string; received?: boolean;
};
export type Review = {
  id: string; productId: string; orderId: string; storeId: string; rating: number;
  quality: number; delivery: number; service: number; text: string; user: string;
  date: string; images: string[]; verified: boolean; sellerReply?: string;
};
export type Chat = {
  storeId: string; customerEmail: string; customerName: string; from: "customer" | "seller";
  text: string; at: string; unread?: boolean;
};
export type Address = { id: string; label: string; recipient: string; phone: string; address: string; isDefault: boolean };
export type PaymentMethod = { id: string; type: "card" | "bank"; label: string; detail: string };

type PersistedState = {
  user: User | null; products: Product[]; shops: Shop[]; cart: CartItem[]; wishlist: string[];
  compare: string[]; orders: Order[]; reviews: Review[]; followed: string[]; chats: Chat[];
  addresses: Address[]; payments: PaymentMethod[];
};

type ProductInput = {
  id?: string; name: string; category: string; brand: string; price: number; stock: number;
  image: string; description: string; specs: Record<string, string>; warranty: number;
};

type State = PersistedState & {
  toasts: string[];
  login: (email: string, role?: Role, name?: string) => void; logout: () => void;
  addCart: (productId: string, storeId?: string) => void;
  updateQty: (productId: string, storeId: string, qty: number) => void;
  removeCart: (productId: string, storeId: string) => void;
  toggleSelect: (productId: string, storeId: string) => void;
  toggleWishlist: (id: string) => void; toggleCompare: (id: string) => void; toggleFollow: (id: string) => void;
  createOrders: () => Order[];
  transitionOrder: (id: string, status: OrderStatus, actor: Role, note?: string, location?: string) => boolean;
  confirmReceipt: (id: string) => void;
  addReview: (orderId: string, productId: string, rating: number, text: string, details?: Partial<Review>) => void;
  updateReview: (id: string, patch: Partial<Review>) => void; deleteReview: (id: string) => void;
  replyReview: (id: string, reply: string) => void;
  sendChat: (storeId: string, from: "customer" | "seller", text: string, customerEmail?: string) => void;
  saveProduct: (input: ProductInput) => Product; deleteProduct: (id: string) => "deleted" | "hidden";
  updateShop: (patch: Partial<Shop>) => void;
  saveAddress: (address: Omit<Address, "id"> & { id?: string }) => void; deleteAddress: (id: string) => void;
  savePayment: (payment: Omit<PaymentMethod, "id">) => void; deletePayment: (id: string) => void;
  toast: (text: string) => void; reset: () => void;
};

const StoreContext = createContext<State | null>(null);
const USERS: Record<string, User> = {
  "customer@demo.com": { email: "customer@demo.com", name: "ณัฐวุฒิ", role: "customer" },
  "seller@demo.com": { email: "seller@demo.com", name: "Tech Shop", role: "seller" },
  "transporter@demo.com": { email: "transporter@demo.com", name: "สมชาย ขนส่ง", role: "transporter" },
};

const baseFlow = mainOrderFlow;
const statusNotes: Partial<Record<OrderStatus, [string, string]>> = {
  CREATED: ["สร้างคำสั่งซื้อแล้ว", "ระบบ Tech-Ecommerce"],
  PAID: ["ยืนยันการชำระเงินเรียบร้อย", "ระบบชำระเงิน"],
  STORE_RECEIVED: ["ร้านค้าได้รับคำสั่งซื้อแล้ว", "Tech Shop"],
  STORE_PREPARING: ["ร้านค้ากำลังจัดเตรียมสินค้า", "Tech Shop"],
  WAITING_PICKUP: ["แพ็กสินค้าเสร็จ รอขนส่งเข้ารับ", "Tech Shop"],
  PICKED_UP: ["ขนส่งรับพัสดุจากร้านค้าแล้ว", "Tech Shop กรุงเทพฯ"],
  IN_TRANSIT: ["พัสดุอยู่ระหว่างการขนส่ง", "ศูนย์กระจายสินค้า"],
  AT_SORTING_CENTER: ["พัสดุถึงศูนย์คัดแยก", "ศูนย์คัดแยกบางนา"],
  LEFT_SORTING_CENTER: ["พัสดุออกจากศูนย์คัดแยก", "ศูนย์คัดแยกบางนา"],
  AT_DESTINATION_HUB: ["พัสดุถึงศูนย์ปลายทาง", "ศูนย์สุขุมวิท"],
  OUT_FOR_DELIVERY: ["พนักงานกำลังนำจ่าย", "เขตวัฒนา"],
  DELIVERED: ["จัดส่งสินค้าเรียบร้อย", "ที่อยู่ผู้รับ"],
  DELIVERY_FAILED: ["ไม่พบผู้รับ กรุณานัดหมายใหม่", "ที่อยู่ผู้รับ"],
  RETURNING: ["พัสดุอยู่ระหว่างตีกลับร้านค้า", "ศูนย์สุขุมวิท"],
  RETURNED_TO_STORE: ["ร้านค้าได้รับสินค้าคืนแล้ว", "Tech Shop"],
  CANCELLED: ["ยกเลิกคำสั่งซื้อแล้ว", "ระบบ Tech-Ecommerce"],
};
const isoAgo = (days: number, hours = 0) => new Date(Date.now() - (days * 24 + hours) * 3600000).toISOString();
const historyTo = (status: OrderStatus, seed: number): StatusEvent[] => {
  const exception: Partial<Record<OrderStatus, OrderStatus[]>> = {
    DELIVERY_FAILED: [...baseFlow.slice(0, -1), "DELIVERY_FAILED"],
    RETURNING: [...baseFlow.slice(0, -1), "DELIVERY_FAILED", "RETURNING"],
    RETURNED_TO_STORE: [...baseFlow.slice(0, -1), "DELIVERY_FAILED", "RETURNING", "RETURNED_TO_STORE"],
    CANCELLED: ["CREATED", "CANCELLED"],
  };
  const flow = exception[status] || baseFlow.slice(0, baseFlow.indexOf(status) + 1);
  return flow.map((item, index) => ({
    status: item,
    timestamp: isoAgo(seed, Math.max(0, flow.length - index) * 4),
    actor: item === "CREATED" || item === "PAID" ? "customer" : baseFlow.indexOf(item) < 5 ? "seller" : "transporter",
    note: statusNotes[item]?.[0] || "อัปเดตสถานะ",
    location: statusNotes[item]?.[1],
  }));
};

const demoStatuses: OrderStatus[] = [
  "PAID", "STORE_RECEIVED", "STORE_PREPARING", "WAITING_PICKUP", "PICKED_UP", "IN_TRANSIT",
  "AT_SORTING_CENTER", "AT_DESTINATION_HUB", "OUT_FOR_DELIVERY", "DELIVERY_FAILED", "DELIVERED", "RETURNING",
];
const customerNames = ["ณัฐวุฒิ ใจดี", "สมชาย ใจดี", "กิตติพงษ์ แสงทอง", "ปวีณา สุขใจ", "ธนภัทร วงศ์ดี"];
const techShopOrders: Order[] = demoStatuses.map((status, index) => ({
  id: `TE2602${String(1101 + index)}`,
  userEmail: index < 5 || index === 10 ? "customer@demo.com" : `customer${index}@demo.com`,
  customerName: customerNames[index % customerNames.length],
  storeId: "tech-shop",
  items: [{ productId: index % 2 ? "p4" : "p1", storeId: "tech-shop", quantity: 1, selected: true }],
  total: index % 2 ? 18990 : 31280,
  status,
  history: historyTo(status, 13 - index),
  tracking: baseFlow.indexOf(status) >= 4 || ["DELIVERY_FAILED", "RETURNING"].includes(status) ? `TEX2602${8800 + index}` : undefined,
  transporter: baseFlow.indexOf(status) >= 4 || ["DELIVERY_FAILED", "RETURNING"].includes(status) ? "Tech Express" : undefined,
  address: `${88 + index}/8 ถนนสุขุมวิท เขตวัฒนา กรุงเทพฯ 10110`,
  createdAt: isoAgo(13 - index),
  eta: "ภายใน 1-2 วัน",
}));
const extraStatuses: OrderStatus[] = ["CREATED", "CANCELLED", "LEFT_SORTING_CENTER", "RETURNED_TO_STORE"];
const extraOrders: Order[] = extraStatuses.map((status, index) => ({
  id: `TE2602${String(1201 + index)}`, userEmail: "customer@demo.com", customerName: "ณัฐวุฒิ ใจดี",
  storeId: "jib", items: [{ productId: index % 2 ? "p5" : "p1", storeId: "jib", quantity: 1, selected: true }],
  total: index % 2 ? 16900 : 29990, status, history: historyTo(status, 5 + index),
  tracking: ["LEFT_SORTING_CENTER", "RETURNED_TO_STORE"].includes(status) ? `OTH2602${9900 + index}` : undefined,
  transporter: ["LEFT_SORTING_CENTER", "RETURNED_TO_STORE"].includes(status) ? "Other Express" : undefined,
  address: "88/8 ถนนสุขุมวิท เขตวัฒนา กรุงเทพฯ 10110", createdAt: isoAgo(5 + index), eta: "ภายใน 1-2 วัน",
}));
const seedOrders: Order[] = [...techShopOrders, ...extraOrders];

const reviewerNames = ["ณัฐวุฒิ ใจดี", "ปวีณา สุขใจ", "กิตติพงษ์ แสงทอง", "ศิริพร มั่นคง", "ธนภัทร วงศ์ดี", "อรทัย แก้วใส", "พงศกร ชัยดี", "วราภรณ์ มีสุข"];
const reviewTemplates = [
  (name: string) => `${name} ใช้งานได้ตรงตามสเปก ประสิทธิภาพดีและตั้งค่าไม่ยาก แพ็กสินค้าแน่นหนามาก`,
  (name: string) => `ลองใช้งาน ${name} ต่อเนื่องแล้วเสถียรดี คุณภาพสมราคา ร้านให้ข้อมูลละเอียดและจัดส่งไว`,
  (name: string) => `ได้รับ ${name} ครบถ้วน กล่องไม่มีรอย อุปกรณ์ด้านในเรียบร้อย ประกันศูนย์ตรวจสอบได้`,
  (name: string) => `${name} ทำงานได้ตามที่คาดหวัง การจัดส่งอาจช้ากว่ากำหนดเล็กน้อย แต่ร้านติดตามให้ดี`,
  (name: string) => `คุณภาพของ ${name} ดีมาก เหมาะกับการใช้งานจริง อัปเกรดแล้วเห็นผลชัดเจน`,
  (name: string) => `${name} โดยรวมใช้งานดี แต่คู่มือค่อนข้างสั้น ต้องค้นหาวิธีตั้งค่าเพิ่มเติมเล็กน้อย`,
];
const seedReviews: Review[] = seedProducts.flatMap((product, productIndex) => {
  const count = 3 + (productIndex % 6);
  return Array.from({ length: count }, (_, reviewIndex) => {
    const offer = product.offers[(productIndex + reviewIndex) % product.offers.length];
    const ratingPattern = [5, 5, 4, 5, 4, 3, 5, 2];
    const rating = ratingPattern[(productIndex + reviewIndex) % ratingPattern.length];
    return {
      id: `review-seed-${product.id}-${reviewIndex + 1}`,
      productId: product.id,
      orderId: `REVIEW-${product.id}-${reviewIndex + 1}`,
      storeId: offer.storeId,
      rating,
      quality: Math.max(2, Math.min(5, rating + (reviewIndex % 2))),
      delivery: Math.max(2, Math.min(5, rating + ((reviewIndex + 1) % 2))),
      service: Math.max(2, Math.min(5, rating + (reviewIndex % 3 === 0 ? 0 : 1))),
      text: reviewTemplates[(productIndex + reviewIndex) % reviewTemplates.length](product.name),
      user: reviewerNames[(productIndex * 2 + reviewIndex) % reviewerNames.length],
      date: isoAgo((productIndex + reviewIndex) % 28 + 1, reviewIndex * 2),
      images: reviewIndex === 1 && productIndex % 4 === 0 ? [product.image] : [],
      verified: true,
      sellerReply: reviewIndex === 0 && productIndex % 3 === 0
        ? "ขอบคุณที่เลือกซื้อสินค้ากับเราครับ หากต้องการคำแนะนำเพิ่มเติมทักมาได้เสมอ"
        : undefined,
    } satisfies Review;
  });
});

const ratingsFromReviews = (reviews: Review[], products: Product[], shops: Shop[]) => ({
  products: products.map((product) => {
    const list = reviews.filter((review) => review.productId === product.id);
    return list.length
      ? { ...product, rating: Number((list.reduce((sum, review) => sum + review.rating, 0) / list.length).toFixed(1)), reviews: list.length }
      : { ...product, rating: 0, reviews: 0 };
  }),
  shops: shops.map((shop) => {
    const list = reviews.filter((review) => review.storeId === shop.id);
    return list.length ? { ...shop, rating: Number((list.reduce((sum, review) => sum + review.rating, 0) / list.length).toFixed(1)) } : shop;
  }),
});

const seedChats: Chat[] = [
  { storeId: "tech-shop", customerEmail: "customer@demo.com", customerName: "ณัฐวุฒิ", from: "customer", text: "มี RTX 5070 พร้อมส่งไหมครับ", at: "10:24", unread: true },
  { storeId: "tech-shop", customerEmail: "customer@demo.com", customerName: "ณัฐวุฒิ", from: "seller", text: "มีพร้อมส่ง 3 ชิ้นครับ", at: "10:25" },
  { storeId: "tech-shop", customerEmail: "somchai@demo.com", customerName: "สมชาย ใจดี", from: "customer", text: "ส่งกรุงเทพใช้เวลากี่วันครับ", at: "09:42", unread: true },
  { storeId: "tech-shop", customerEmail: "kitti@demo.com", customerName: "กิตติพงษ์", from: "customer", text: "เมนบอร์ดรองรับ Ryzen 9800X3D ไหม", at: "เมื่อวาน" },
  { storeId: "tech-shop", customerEmail: "paweena@demo.com", customerName: "ปวีณา", from: "customer", text: "ขอใบกำกับภาษีได้ไหมคะ", at: "เมื่อวาน", unread: true },
  { storeId: "tech-shop", customerEmail: "thanapat@demo.com", customerName: "ธนภัทร", from: "customer", text: "สินค้ารับประกันกี่ปีครับ", at: "จันทร์" },
];

const initialShops = seedStores.map((shop) => ({ ...shop, phone: "02-123-4567", address: "88 ถนนสุขุมวิท กรุงเทพฯ", businessId: "0105566123456", registrationStatus: "approved" as const }));
const seededRatings = ratingsFromReviews(seedReviews, seedProducts, initialShops);
seedProducts.splice(0, seedProducts.length, ...seededRatings.products);
seedStores.splice(0, seedStores.length, ...seededRatings.shops);
const initial: PersistedState = {
  user: null,
  products: seededRatings.products.map((product) => ({ ...product, offers: product.offers.map((offer) => ({ ...offer })) })),
  shops: seededRatings.shops,
  cart: [], wishlist: ["p5", "p25"], compare: ["p1"], orders: seedOrders,
  reviews: seedReviews, followed: ["jib"], chats: seedChats,
  addresses: [{ id: "address-1", label: "บ้าน", recipient: "ณัฐวุฒิ ใจดี", phone: "089-123-4567", address: "88/8 ถนนสุขุมวิท เขตวัฒนา กรุงเทพฯ 10110", isDefault: true }],
  payments: [{ id: "payment-1", type: "card", label: "Visa", detail: "•••• 4242" }],
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PersistedState>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("tech-market-state-v3") || "null");
      if (!saved) return initial;
      const userReviews = (saved.reviews || []).filter((review: Review) => !review.id.startsWith("review-seed-"));
      const reviews = [...seedReviews, ...userReviews];
      const rated = ratingsFromReviews(reviews, saved.products || initial.products, saved.shops || initial.shops);
      return { ...initial, ...saved, ...rated, reviews };
    } catch { return initial; }
  });
  const [toasts, setToasts] = useState<string[]>([]);
  useEffect(() => {
    localStorage.setItem("tech-market-state-v3", JSON.stringify(data));
    seedProducts.splice(0, seedProducts.length, ...data.products);
    seedStores.splice(0, seedStores.length, ...data.shops);
  }, [data]);
  const toast = (text: string) => {
    setToasts((current) => [...current, text]);
    window.setTimeout(() => setToasts((current) => current.slice(1)), 2800);
  };
  const login = (email: string, role?: Role, name?: string) => setData((current) => {
    const user = USERS[email] || { email, name: name || email.split("@")[0], role: role || "customer" };
    const isNewSeller = user.role === "seller" && email !== "seller@demo.com";
    return {
      ...current, user,
      shops: current.shops.map((shop) => shop.id === "tech-shop"
        ? { ...shop, registrationStatus: isNewSeller ? "unregistered" : user.role === "seller" ? "approved" : shop.registrationStatus }
        : shop),
    };
  });
  const logout = () => setData((current) => ({ ...current, user: null }));
  const productById = (id: string) => data.products.find((product) => product.id === id) || getSeedProduct(id);
  const addCart = (productId: string, storeId?: string) => {
    const product = productById(productId);
    const selectedStore = storeId || [...product.offers].sort((a, b) => a.price - b.price)[0].storeId;
    setData((current) => {
      const found = current.cart.find((item) => item.productId === productId && item.storeId === selectedStore);
      const offer = product.offers.find((item) => item.storeId === selectedStore)!;
      return {
        ...current,
        cart: found
          ? current.cart.map((item) => item === found ? { ...item, quantity: Math.min(item.quantity + 1, offer.stock) } : item)
          : [...current.cart, { productId, storeId: selectedStore, quantity: 1, selected: true }],
      };
    });
    toast("เพิ่มสินค้าในตะกร้าแล้ว");
  };
  const updateQty = (productId: string, storeId: string, qty: number) => setData((current) => ({
    ...current,
    cart: current.cart.map((item) => item.productId === productId && item.storeId === storeId
      ? { ...item, quantity: Math.max(1, Math.min(qty, productById(productId).offers.find((offer) => offer.storeId === storeId)!.stock)) }
      : item),
  }));
  const removeCart = (productId: string, storeId: string) => setData((current) => ({ ...current, cart: current.cart.filter((item) => !(item.productId === productId && item.storeId === storeId)) }));
  const toggleSelect = (productId: string, storeId: string) => setData((current) => ({ ...current, cart: current.cart.map((item) => item.productId === productId && item.storeId === storeId ? { ...item, selected: !item.selected } : item) }));
  const toggleList = (key: "wishlist" | "compare" | "followed", id: string, max = 99) => setData((current) => {
    const values = current[key]; const exists = values.includes(id);
    if (!exists && values.length >= max) { toast(`เพิ่มได้สูงสุด ${max} รายการ`); return current; }
    return { ...current, [key]: exists ? values.filter((value) => value !== id) : [...values, id] };
  });
  const createOrders = () => {
    const selected = data.cart.filter((item) => item.selected);
    const grouped = selected.reduce<Record<string, CartItem[]>>((result, item) => {
      (result[item.storeId] ||= []).push(item); return result;
    }, {});
    const made: Order[] = Object.entries(grouped).map(([storeId, items], index) => ({
      id: `TE${Date.now().toString().slice(-8)}${index + 1}`,
      userEmail: data.user?.email || "customer@demo.com",
      customerName: data.user?.name || "ณัฐวุฒิ",
      storeId, items,
      total: items.reduce((sum, item) => {
        const offer = productById(item.productId).offers.find((value) => value.storeId === storeId)!;
        return sum + offer.price * item.quantity + offer.shipping;
      }, 0),
      status: "CREATED",
      history: [{ status: "CREATED", timestamp: new Date().toISOString(), actor: "customer", note: "สร้างคำสั่งซื้อ", location: "ระบบ Tech-Ecommerce" }],
      address: data.addresses.find((address) => address.isDefault)?.address || data.addresses[0]?.address || "กรุงเทพฯ",
      createdAt: new Date().toISOString(), eta: "ภายใน 2-3 วัน",
    }));
    setData((current) => ({ ...current, orders: [...made, ...current.orders], cart: current.cart.filter((item) => !item.selected) }));
    return made;
  };
  const transitionOrder = (id: string, status: OrderStatus, actor: Role, note = "", location = "") => {
    const order = data.orders.find((item) => item.id === id);
    if (!order || !transitions[order.status]?.includes(status)) { toast("ไม่สามารถเปลี่ยนสถานะนี้ได้"); return false; }
    setData((current) => ({
      ...current,
      orders: current.orders.map((item) => item.id === id ? {
        ...item, status,
        tracking: status === "WAITING_PICKUP" && !item.tracking ? `TEX${Date.now().toString().slice(-9)}` : item.tracking,
        transporter: status === "WAITING_PICKUP" ? "Tech Express" : item.transporter,
        history: [...item.history, {
          status, timestamp: new Date().toISOString(), actor,
          note: note || statusNotes[status]?.[0] || "อัปเดตสถานะ",
          location: location || statusNotes[status]?.[1],
        }],
      } : item),
    }));
    toast("อัปเดตสถานะสำเร็จ"); return true;
  };
  const recalculateRatings = ratingsFromReviews;
  const addReview = (orderId: string, productId: string, rating: number, text: string, details: Partial<Review> = {}) => setData((current) => {
    const order = current.orders.find((item) => item.id === orderId);
    const review: Review = {
      id: crypto.randomUUID(), orderId, productId, storeId: order?.storeId || "tech-shop",
      rating, quality: details.quality || rating, delivery: details.delivery || rating,
      service: details.service || rating, text, user: current.user?.name || "ลูกค้า",
      date: new Date().toISOString(), images: details.images || [], verified: true,
    };
    const reviews = [...current.reviews.filter((item) => !(item.orderId === orderId && item.productId === productId)), review];
    return { ...current, reviews, ...recalculateRatings(reviews, current.products, current.shops) };
  });
  const updateReview = (id: string, patch: Partial<Review>) => setData((current) => {
    const reviews = current.reviews.map((review) => review.id === id ? { ...review, ...patch } : review);
    return { ...current, reviews, ...recalculateRatings(reviews, current.products, current.shops) };
  });
  const deleteReview = (id: string) => setData((current) => {
    const reviews = current.reviews.filter((review) => review.id !== id);
    return { ...current, reviews, ...recalculateRatings(reviews, current.products, current.shops) };
  });
  const replyReview = (id: string, sellerReply: string) => updateReview(id, { sellerReply });
  const sendChat = (storeId: string, from: "customer" | "seller", text: string, customerEmail?: string) => setData((current) => {
    const email = customerEmail || current.user?.email || "customer@demo.com";
    const existing = current.chats.find((chat) => chat.storeId === storeId && chat.customerEmail === email);
    return {
      ...current,
      chats: [...current.chats, {
        storeId, customerEmail: email, customerName: existing?.customerName || current.user?.name || "ลูกค้า",
        from, text, at: new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }),
        unread: from === "customer",
      }],
    };
  });
  const saveProduct = (input: ProductInput) => {
    let saved!: Product;
    setData((current) => {
      const found = input.id ? current.products.find((product) => product.id === input.id) : undefined;
      if (found) {
        saved = {
          ...found, name: input.name, category: input.category, brand: input.brand,
          image: input.image || found.image, description: input.description, specs: input.specs,
          offers: found.offers.some((offer) => offer.storeId === "tech-shop")
            ? found.offers.map((offer) => offer.storeId === "tech-shop" ? { ...offer, price: input.price, stock: input.stock, warranty: input.warranty } : offer)
            : [...found.offers, { storeId: "tech-shop", price: input.price, stock: input.stock, shipping: 60, days: 2, warranty: input.warranty }],
        };
        return { ...current, products: current.products.map((product) => product.id === saved.id ? saved : product) };
      }
      saved = {
        id: `custom-${Date.now()}`, name: input.name, category: input.category, brand: input.brand,
        rating: 0, reviews: 0, image: input.image || seedProducts[0].image, description: input.description,
        specs: input.specs, history: [input.price], offers: [{ storeId: "tech-shop", price: input.price, stock: input.stock, shipping: 60, days: 2, warranty: input.warranty }],
      };
      return { ...current, products: [saved, ...current.products] };
    });
    toast(input.id ? "บันทึกการแก้ไขสินค้าแล้ว" : "เพิ่มสินค้าใหม่แล้ว");
    return saved;
  };
  const deleteProduct = (id: string) => {
    const open = data.orders.some((order) => !["DELIVERED", "CANCELLED", "RETURNED_TO_STORE"].includes(order.status) && order.items.some((item) => item.productId === id));
    setData((current) => ({ ...current, products: open ? current.products.map((product) => product.id === id ? { ...product, hidden: true } : product) : current.products.filter((product) => product.id !== id) }));
    toast(open ? "สินค้านี้อยู่ในออเดอร์ที่เปิดอยู่ จึงซ่อนสินค้าแทนการลบ" : "ลบสินค้าแล้ว");
    return open ? "hidden" : "deleted";
  };
  const updateShop = (patch: Partial<Shop>) => setData((current) => ({ ...current, shops: current.shops.map((shop) => shop.id === "tech-shop" ? { ...shop, ...patch } : shop) }));
  const saveAddress = (address: Omit<Address, "id"> & { id?: string }) => setData((current) => {
    const id = address.id || crypto.randomUUID();
    const addresses = address.isDefault ? current.addresses.map((item) => ({ ...item, isDefault: false })) : current.addresses;
    return { ...current, addresses: addresses.some((item) => item.id === id) ? addresses.map((item) => item.id === id ? { ...address, id } : item) : [...addresses, { ...address, id }] };
  });
  const deleteAddress = (id: string) => setData((current) => ({ ...current, addresses: current.addresses.filter((item) => item.id !== id) }));
  const savePayment = (payment: Omit<PaymentMethod, "id">) => setData((current) => ({ ...current, payments: [...current.payments, { ...payment, id: crypto.randomUUID() }] }));
  const deletePayment = (id: string) => setData((current) => ({ ...current, payments: current.payments.filter((item) => item.id !== id) }));
  const confirmReceipt = (id: string) => { setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === id ? { ...order, received: true } : order) })); toast("ยืนยันรับสินค้าแล้ว"); };
  const reset = () => { setData(initial); localStorage.removeItem("tech-market-state-v3"); toast("รีเซ็ตข้อมูลเดโมแล้ว"); };
  const value = useMemo<State>(() => ({
    ...data, toasts, login, logout, addCart, updateQty, removeCart, toggleSelect,
    toggleWishlist: (id) => toggleList("wishlist", id),
    toggleCompare: (id) => toggleList("compare", id, 4),
    toggleFollow: (id) => toggleList("followed", id),
    createOrders, transitionOrder, confirmReceipt, addReview, updateReview, deleteReview, replyReview,
    sendChat, saveProduct, deleteProduct, updateShop, saveAddress, deleteAddress, savePayment, deletePayment,
    toast, reset,
  }), [data, toasts]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => {
  const value = useContext(StoreContext);
  if (!value) throw new Error("StoreProvider missing");
  return value;
};
