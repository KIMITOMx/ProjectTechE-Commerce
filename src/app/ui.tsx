import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  Bot, Box, Headphones, Heart, MessageCircle, Monitor, Package, Search,
  Shield, ShoppingBag, ShoppingCart, Star, Store, Truck, User, Zap,
} from "lucide-react";
import {
  categoryLabels, exceptionOrderStatuses, getProduct, getStore, lowest, mainOrderFlow,
  money, Product, statusHints, statusLabel,
} from "./data";
import { Order, useStore } from "./store";

export function Button({ children, variant = "primary", size = "m", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" | "cyan"; size?: "s" | "m" | "l" }) {
  return <button className={`btn btn-${variant} btn-${size} ${className}`} {...props}>{children}</button>;
}
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`input ${props.className || ""}`} {...props} />;
}
export function Badge({ children, tone = "blue" }: { children: ReactNode; tone?: "blue" | "cyan" | "green" | "amber" | "red" | "neutral" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
export function Rating({ value, count }: { value: number; count?: number }) {
  return <span className="rating"><Star size={15} fill="currentColor" /> <b>{value}</b>{count !== undefined && <span>({count.toLocaleString("th-TH")})</span>}</span>;
}
export function SectionTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return <div className="section-head"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2></div>{action}</div>;
}

export function ProductCard({ product }: { product: Product }) {
  const store = useStore();
  return <article className="product-card">
    <Link className="product-image" to={`/product/${product.id}`}><img src={product.image} alt={product.name} /></Link>
    <div className="product-content">
      <div className="product-topline"><Badge tone="neutral">{product.brand}</Badge><button className={`icon-button ${store.wishlist.includes(product.id) ? "active" : ""}`} onClick={() => store.toggleWishlist(product.id)} aria-label="รายการโปรด"><Heart size={19} fill={store.wishlist.includes(product.id) ? "currentColor" : "none"} /></button></div>
      <Link to={`/product/${product.id}`} className="product-name">{product.name}</Link>
      <span className="product-category">{categoryLabels[product.category] || product.category}</span>
      <Rating value={product.rating} count={product.reviews} />
      <div className="price-label">เริ่มต้น <strong>{money(lowest(product))}</strong></div>
      <div className="muted">ขายใน {product.offers.length} ร้าน</div>
      <div className="card-actions">
        <Button variant="secondary" size="s" onClick={() => { store.toggleCompare(product.id); store.toast("อัปเดตรายการเปรียบเทียบแล้ว"); }}><ShoppingBag size={16} /> เปรียบเทียบ</Button>
        <Button size="s" onClick={() => store.addCart(product.id)}><ShoppingCart size={16} /> ใส่ตะกร้า</Button>
      </div>
    </div>
  </article>;
}

export function StatusPill({ status }: { status: keyof typeof statusLabel }) {
  const tone = status === "CREATED" ? "amber" : status === "DELIVERED" ? "green" : ["CANCELLED", "DELIVERY_FAILED", "RETURNING", "RETURNED_TO_STORE"].includes(status) ? "red" : ["IN_TRANSIT", "AT_SORTING_CENTER", "LEFT_SORTING_CENTER", "OUT_FOR_DELIVERY", "AT_DESTINATION_HUB"].includes(status) ? "cyan" : "blue";
  return <Badge tone={tone}>{statusLabel[status]}</Badge>;
}

export function OrderProgress({ order }: { order: Order }) {
  const historyIndexes = order.history.map((event) => mainOrderFlow.indexOf(event.status)).filter((index) => index >= 0);
  const reached = Math.max(0, ...historyIndexes);
  const current = mainOrderFlow.indexOf(order.status);
  const position = current >= 0 ? current : reached;
  const percent = Math.max(2, (position / (mainOrderFlow.length - 1)) * 100);
  return <div className="order-progress" aria-label={`ความคืบหน้า ${statusLabel[order.status]}`}>
    <div><i style={{ width: `${percent}%` }} /></div>
    <span>สั่งซื้อ</span><b>{statusLabel[order.status]}</b><span>จัดส่งสำเร็จ</span>
  </div>;
}

export function OrderTimeline({ order, compact = false }: { order: Order; compact?: boolean }) {
  const currentMainIndex = mainOrderFlow.indexOf(order.status);
  const reachedIndex = Math.max(0, ...order.history.map((event) => mainOrderFlow.indexOf(event.status)).filter((index) => index >= 0));
  const exceptionEvents = order.history.filter((event) => exceptionOrderStatuses.includes(event.status));
  return <div className={`timeline ${compact ? "compact-timeline" : ""}`}>
    {mainOrderFlow.map((status, index) => {
      const events = order.history.filter((event) => event.status === status);
      const event = events.at(-1);
      const isCurrent = currentMainIndex === index;
      const isDone = currentMainIndex >= 0 ? index < currentMainIndex : index <= reachedIndex;
      return <div className={`timeline-item ${isDone ? "done" : isCurrent ? "current" : "future"}`} key={status}>
        <span>{isDone ? "✓" : index + 1}</span>
        <div><b>{statusLabel[status]}</b>
          {event && (isDone || isCurrent) ? <><p>{new Date(event.timestamp).toLocaleString("th-TH")} · {event.location || "ระบบ Tech-Ecommerce"}</p><small>{event.note}</small></> : <><p>รอดำเนินการ</p>{statusHints[status] && <small>{statusHints[status]}</small>}</>}
        </div>
      </div>;
    })}
    {exceptionEvents.map((event, index) => <div className="timeline-item exception current" key={`${event.status}-${index}`}>
      <span>!</span><div><b>{statusLabel[event.status]}</b><p>{new Date(event.timestamp).toLocaleString("th-TH")} · {event.location || "ระบบ Tech-Ecommerce"}</p><small>{event.note}</small></div>
    </div>)}
    <details className="exception-legend"><summary>ขั้นตอนพิเศษ</summary><p>นำจ่ายไม่สำเร็จอาจนำจ่ายอีกครั้ง หรือตีกลับสินค้าจนร้านค้าได้รับสินค้าคืน รวมถึงกรณียกเลิกคำสั่งซื้อ</p></details>
  </div>;
}

function Navbar() {
  const store = useStore();
  const navigate = useNavigate(); const location = useLocation(); const searchRef = useRef<HTMLDivElement>(null); const profileRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(""); const [debounced, setDebounced] = useState(""); const [searchOpen, setSearchOpen] = useState(false); const [profileOpen, setProfileOpen] = useState(false); const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>(() => JSON.parse(localStorage.getItem("tech-recent-searches") || "[]"));
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(query), 150); return () => window.clearTimeout(timer); }, [query]);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setSearchOpen(false);
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", close); return () => document.removeEventListener("mousedown", close);
  }, []);
  const suggestions = debounced ? store.products.filter((product) => !product.hidden && `${product.name} ${product.brand}`.toLowerCase().includes(debounced.toLowerCase())).slice(0, 6) : [];
  const categorySuggestions = debounced ? Object.entries(categoryLabels).filter(([key, label]) => `${key} ${label}`.toLowerCase().includes(debounced.toLowerCase())).slice(0, 3) : [];
  const choices = [...suggestions.map((product) => ({ type: "product", value: product.id })), ...categorySuggestions.map(([key]) => ({ type: "category", value: key }))];
  const remember = (value: string) => { const next = [value, ...recent.filter((item) => item !== value)].slice(0, 6); setRecent(next); localStorage.setItem("tech-recent-searches", JSON.stringify(next)); };
  const goSearch = (value = query) => { if (!value.trim()) return; remember(value); setSearchOpen(false); navigate(`/search?q=${encodeURIComponent(value)}`); };
  const choose = (index: number) => {
    const choice = choices[index];
    if (!choice) return goSearch();
    setSearchOpen(false);
    navigate(choice.type === "product" ? `/product/${choice.value}` : `/category/${choice.value}`);
  };
  const submit = (event: FormEvent) => { event.preventDefault(); active >= 0 ? choose(active) : goSearch(); };
  const highlight = (text: string) => {
    const index = text.toLowerCase().indexOf(debounced.toLowerCase());
    if (!debounced || index < 0) return text;
    return <>{text.slice(0, index)}<b>{text.slice(index, index + debounced.length)}</b>{text.slice(index + debounced.length)}</>;
  };
  const links = [["/", "หน้าหลัก"], ["/products", "สินค้า"], ["/categories", "หมวดหมู่"], ["/compare/p1", "เปรียบเทียบ"], ["/ai-recommend", "AI แนะนำ"]];
  return <header className="navbar">
    <div className="nav-inner">
      <Link to="/" className="brand"><img src="/brand/logo-horizontal.svg" alt="Tech-Ecommerce" /></Link>
      <nav className="nav-links">{links.map(([to, label]) => <NavLink className={to === "/categories" && location.pathname.startsWith("/category/") ? "active" : ""} key={to} to={to} end={to === "/"}>{label}</NavLink>)}</nav>
      <div className="nav-search-wrap" ref={searchRef}><form className="nav-search" onSubmit={submit}><Search size={19} /><input value={query} onFocus={() => setSearchOpen(true)} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); setActive(-1); }} onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); setActive((value) => Math.min(choices.length - 1, value + 1)); } if (event.key === "ArrowUp") { event.preventDefault(); setActive((value) => Math.max(-1, value - 1)); } if (event.key === "Escape") setSearchOpen(false); }} placeholder="ค้นหาสินค้า แบรนด์ หรือรุ่น..." /></form>{searchOpen && <div className="search-suggestions">{query ? <>{suggestions.map((product,index) => <button className={active === index ? "active" : ""} onMouseDown={() => choose(index)} key={product.id}><img src={product.image} /><span><b>{highlight(product.name)}</b><small>เริ่มต้น {money(lowest(product))}</small></span></button>)}{categorySuggestions.map(([key,label],index) => <button className={active === suggestions.length + index ? "active" : ""} onMouseDown={() => choose(suggestions.length + index)} key={key}><span className="suggest-icon"><Box /></span><span><b>ใน หมวด{label}</b><small>ดูสินค้าทั้งหมดใน {key}</small></span></button>)}</> : <div className="recent-searches"><div><b>การค้นหาล่าสุด</b>{recent.length > 0 && <button onMouseDown={() => { setRecent([]); localStorage.removeItem("tech-recent-searches"); }}>ล้าง</button>}</div>{recent.length ? recent.map((item) => <button key={item} onMouseDown={() => { setQuery(item); goSearch(item); }}><Search /> {item}</button>) : <p>ยังไม่มีประวัติการค้นหา</p>}</div>}</div>}</div>
      <div className="nav-icons">
        <Link to="/ai-chat" className="icon-button ai-dot" aria-label="AI Chat"><Bot /></Link>
        <Link to="/chat/tech-shop" className="icon-button" aria-label="ข้อความ"><MessageCircle /></Link>
        <Link to="/wishlist" className="icon-button count-wrap" aria-label="รายการโปรด"><Heart />{store.wishlist.length > 0 && <i>{store.wishlist.length}</i>}</Link>
        <Link to="/cart" className="icon-button count-wrap" aria-label="ตะกร้า"><ShoppingCart />{store.cart.length > 0 && <i>{store.cart.length}</i>}</Link>
        <div className="profile-menu-wrap" ref={profileRef}><button className="profile-link" onClick={() => store.user ? setProfileOpen(!profileOpen) : navigate("/login")}><span><User size={19} /></span><div><small>{store.user ? "สวัสดี" : "เข้าสู่ระบบ"}</small><b>{store.user?.name || "บัญชีของฉัน"}</b></div></button>{profileOpen && <div className="profile-dropdown"><Link to="/profile/info" onClick={() => setProfileOpen(false)}><User /> บัญชีของฉัน</Link><Link to="/profile/orders" onClick={() => setProfileOpen(false)}><Package /> คำสั่งซื้อ</Link><Link to="/orders" onClick={() => setProfileOpen(false)}><Truck /> ตรวจสอบสถานะสินค้า</Link><Link to="/profile/wishlist" onClick={() => setProfileOpen(false)}><Heart /> รายการโปรด</Link><button onClick={() => { store.logout(); setProfileOpen(false); navigate("/login"); }}><User /> ออกจากระบบ</button></div>}</div>
      </div>
    </div>
  </header>;
}

function Footer() {
  return <footer className="footer"><div className="footer-grid">
    <div><img src="/brand/logo-stacked.svg" alt="Tech-Ecommerce" /><p>เปรียบเทียบราคาเทคโนโลยี จากทุกร้านในที่เดียว</p></div>
    <div><b>เลือกซื้อสินค้า</b><Link to="/category/GPU">GPU (Graphics Cards)</Link><Link to="/category/CPU">CPU</Link><Link to="/category/Laptop">Laptop</Link></div>
    <div><b>ช่วยเหลือ</b><Link to="/help">ศูนย์ช่วยเหลือ</Link><Link to="/orders">ติดตามคำสั่งซื้อ</Link><Link to="/help">การรับประกัน</Link></div>
    <div><b>สำหรับพาร์ทเนอร์</b><Link to="/seller/dashboard">ศูนย์ผู้ขาย</Link><Link to="/transporter/dashboard">ศูนย์ขนส่ง</Link><Link to="/register">สมัครเป็นพาร์ทเนอร์</Link></div>
  </div><div className="copyright">© 2025 Tech-Ecommerce · SMART TECH · BETTER LIFE</div></footer>;
}

export function CustomerLayout() {
  return <><Navbar /><main className="page"><Outlet /></main><Footer /><DemoMenu /><Toasts /></>;
}

const sellerNav = [
  ["/seller/dashboard", Monitor, "ภาพรวม"],
  ["/seller/products", Package, "สินค้า"],
  ["/seller/orders", Box, "คำสั่งซื้อ"],
  ["/seller/reviews", Star, "รีวิว"],
  ["/seller/chat", MessageCircle, "แชทลูกค้า"],
  ["/seller/profile", Store, "แก้ไขรายละเอียดร้านค้า"],
];
const transportNav = [
  ["/transporter/dashboard", Monitor, "ภาพรวม"],
  ["/transporter/jobs", Truck, "งานขนส่ง"],
];

export function PortalLayout({ role }: { role: "seller" | "transporter" }) {
  const store = useStore(); const nav = role === "seller" ? sellerNav : transportNav;
  return <div className="portal">
    <aside className="sidebar">
      <Link to={nav[0][0] as string} className="side-brand"><img src="/brand/logo-icon.svg" alt="" /><span>Tech-<b>Ecommerce</b></span></Link>
      <div className="portal-label">{role === "seller" ? "SELLER CENTER" : "TRANSPORT CENTER"}</div>
      <nav>{nav.map(([to, Icon, label]) => { const NavIcon = Icon ?? Box; return <NavLink key={to as string} to={to as string}><NavIcon size={20} />{label as string}</NavLink>; })}</nav>
      <div className="side-bottom"><Link to="/help"><Headphones size={19} /> ช่วยเหลือ</Link><button onClick={() => { store.logout(); location.href = "/login"; }}><User size={19} /> ออกจากระบบ</button></div>
    </aside>
    <div className="portal-main"><div className="topbar"><div><Box size={22} /><span>{role === "seller" ? "ศูนย์ผู้ขาย Tech Shop" : "ศูนย์จัดส่ง Tech Express"}</span></div><div className="top-user"><span>{store.user?.name || "บัญชีเดโม"}</span><User /></div></div><div className="portal-content"><Outlet /></div></div>
    <DemoMenu /><Toasts />
  </div>;
}

function Toasts() {
  const { toasts } = useStore();
  return <div className="toast-stack">{toasts.map((text, i) => <div className="toast" key={`${text}-${i}`}><Zap size={17} />{text}</div>)}</div>;
}

function DemoMenu() {
  const store = useStore(); const navigate = useNavigate(); const [open, setOpen] = useState(false);
  const switchTo = (email: string, role: "customer" | "seller" | "transporter", path: string) => { store.login(email, role); setOpen(false); navigate(path); };
  return <div className="demo-menu">{open && <div className="demo-pop">
    <div className="demo-head"><b>Demo Menu</b><button onClick={() => setOpen(false)}><Box size={18} /></button></div>
    <p>สลับบทบาทเพื่อทดสอบข้อมูลชุดเดียวกัน</p>
    <Button variant="secondary" onClick={() => switchTo("customer@demo.com", "customer", "/")}>ลูกค้า · ณัฐวุฒิ</Button>
    <Button variant="secondary" onClick={() => switchTo("seller@demo.com", "seller", "/seller/dashboard")}>ผู้ขาย · Tech Shop</Button>
    <Button variant="secondary" onClick={() => switchTo("transporter@demo.com", "transporter", "/transporter/dashboard")}>ขนส่ง · Tech Express</Button>
    <button className="reset-link" onClick={store.reset}>รีเซ็ตข้อมูลเดโม</button>
  </div>}<button className="demo-trigger" onClick={() => setOpen(!open)}><Zap size={18} /> Demo Menu <Zap size={16} /></button></div>;
}

export function StoreLogo({ id }: { id: string }) {
  const name = getStore(id).name;
  return <span className="store-logo">{name.slice(0, 2).toUpperCase()}</span>;
}
