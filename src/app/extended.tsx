import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import {
  Bot, Box, Cpu, Gamepad2, HardDrive, Heart, Laptop, MemoryStick, MessageCircle,
  Monitor, Package, Pencil, Search, Shield, ShoppingBag, Star, Store, Trash2,
  Truck, User, Wallet, Zap,
} from "lucide-react";
import {
  categoryLabels, getProduct, getStore, lowest, money, OrderStatus, Product,
  statusLabel, transitions,
} from "./data";
import { Address, Order, Review, useStore } from "./store";
import { Badge, Button, Input, OrderProgress, OrderTimeline, ProductCard, Rating, SectionTitle, StatusPill, StoreLogo } from "./ui";

const categoryIcons = [Cpu, Zap, MemoryStick, HardDrive, Package, Wallet, Box, Monitor, Laptop, Gamepad2];
const categoryKeys = ["CPU", "GPU", "RAM", "Storage", "Motherboard", "PSU", "Case", "Monitor", "Laptop", "Gaming Gear", "Phone"];

function Modal({ title, children, onClose, wide = false }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <div className={`modal ${wide ? "modal-wide" : ""}`}>
      <div className="modal-title"><h2>{title}</h2><button aria-label="ปิด" onClick={onClose}>×</button></div>
      {children}
    </div>
  </div>;
}

export function CategoriesPage() {
  const { products } = useStore();
  return <div className="content-section">
    <div className="breadcrumbs"><Link to="/">หน้าหลัก</Link><Zap size={14} /><span>หมวดหมู่สินค้า</span></div>
    <SectionTitle eyebrow="เลือกตามประเภทอุปกรณ์" title="หมวดหมู่เทคโนโลยี" />
    <div className="category-page-grid">{categoryKeys.map((key, index) => {
      const Icon = categoryIcons[index % categoryIcons.length] ?? Box;
      const count = products.filter((product) => product.category === key && !product.hidden).length;
      return <Link to={`/category/${encodeURIComponent(key)}`} className="category-page-card" key={key}>
        <span><Icon /></span><div><h3>{categoryLabels[key]}</h3></div><b>{count} สินค้า</b>
      </Link>;
    })}</div>
  </div>;
}

const parseNumber = (value: string | null, fallback: number) => {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value); return Number.isFinite(parsed) ? parsed : fallback;
};

export function CatalogPage() {
  const { products, shops } = useStore();
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const selectedBrands = params.get("brands")?.split(",").filter(Boolean) || [];
  const selectedStores = params.get("stores")?.split(",").filter(Boolean) || [];
  const allPrices = products.flatMap((product) => product.offers.map((offer) => offer.price));
  const minCatalog = Math.min(...allPrices);
  const maxCatalog = Math.max(...allPrices);
  const min = parseNumber(params.get("min"), minCatalog);
  const max = parseNumber(params.get("max"), maxCatalog);
  const rating = parseNumber(params.get("rating"), 0);
  const inStock = params.get("stock") === "1";
  const sort = params.get("sort") || "relevant";
  const page = Math.max(1, parseNumber(params.get("page"), 1));
  const pageSize = 12;
  const category = slug ? decodeURIComponent(slug) : params.get("category") || "";
  const categoryProducts = products.filter((product) => !product.hidden && (!category || product.category.toLowerCase() === category.toLowerCase()));
  const brands = [...new Set(categoryProducts.map((product) => product.brand))].sort();
  const update = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (!value) next.delete(key); else next.set(key, value);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  };
  const toggleCsv = (key: string, value: string) => {
    const current = params.get(key)?.split(",").filter(Boolean) || [];
    update(key, current.includes(value) ? current.filter((item) => item !== value).join(",") : [...current, value].join(","));
  };
  const results = useMemo(() => {
    let list = categoryProducts.filter((product) => {
      const text = `${product.name} ${product.brand} ${product.category}`.toLowerCase();
      const offers = product.offers.filter((offer) => !selectedStores.length || selectedStores.includes(offer.storeId));
      return (!query || text.includes(query.toLowerCase()))
        && (!selectedBrands.length || selectedBrands.includes(product.brand))
        && offers.some((offer) => offer.price >= min && offer.price <= max)
        && (!rating || product.rating >= rating)
        && (!inStock || offers.some((offer) => offer.stock > 0))
        && offers.length > 0;
    });
    if (sort === "low") list = [...list].sort((a, b) => lowest(a) - lowest(b));
    if (sort === "high") list = [...list].sort((a, b) => lowest(b) - lowest(a));
    if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [categoryProducts, query, selectedBrands.join(","), selectedStores.join(","), min, max, rating, inStock, sort]);
  const chips: { label: string; clear: () => void }[] = [
    ...selectedBrands.map((brand) => ({ label: brand, clear: () => toggleCsv("brands", brand) })),
    ...selectedStores.map((id) => ({ label: shops.find((shop) => shop.id === id)?.name || id, clear: () => toggleCsv("stores", id) })),
    ...(rating ? [{ label: `${rating}★ ขึ้นไป`, clear: () => update("rating") }] : []),
    ...(inStock ? [{ label: "มีสินค้า", clear: () => update("stock") }] : []),
    ...(params.has("min") || params.has("max") ? [{ label: `${money(min)}–${money(max)}`, clear: () => { update("min"); update("max"); } }] : []),
  ];
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const visibleResults = results.slice((Math.min(page, pageCount) - 1) * pageSize, Math.min(page, pageCount) * pageSize);
  const clearAll = () => setParams(query ? { q: query } : {}, { replace: true });
  return <div className="content-section listing-page">
    <div className="breadcrumbs"><Link to="/">หน้าหลัก</Link><Zap size={14} /><span>{category ? categoryLabels[category] || category : query ? `ค้นหา “${query}”` : "สินค้าทั้งหมด"}</span></div>
    <div className="listing-title"><h1>{category ? categoryLabels[category] || category : query ? `ผลการค้นหา “${query}”` : "สินค้าทั้งหมด"}</h1><p>ตัวกรองทุกตัวอัปเดตผลลัพธ์และ URL แบบเรียลไทม์</p></div>
    <div className="listing-layout">
      <aside className="filters">
        <h3><Search size={18} /> ตัวกรอง</h3>
        <label>ค้นหาในรายการ</label><Input value={query} onChange={(event) => update("q", event.target.value)} placeholder="ชื่อ แบรนด์ หรือรุ่น" />
        <label>แบรนด์</label><div className="filter-options">{brands.map((brand) => <label className="check-row" key={brand}><input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => toggleCsv("brands", brand)} />{brand}</label>)}</div>
        <label>ช่วงราคา</label><div className="range-row"><Input type="number" value={params.get("min") || ""} placeholder={money(minCatalog)} onChange={(event) => update("min", event.target.value)} /><span>—</span><Input type="number" value={params.get("max") || ""} placeholder={money(maxCatalog)} onChange={(event) => update("max", event.target.value)} /></div>
        <input className="range" type="range" min="0" max={maxCatalog} step="500" value={max} onChange={(event) => update("max", event.target.value)} />
        <label>ร้านค้า</label>{shops.map((shop) => <label className="check-row" key={shop.id}><input type="checkbox" checked={selectedStores.includes(shop.id)} onChange={() => toggleCsv("stores", shop.id)} />{shop.name}</label>)}
        <label>คะแนนสินค้า</label>{[4, 3].map((value) => <label className="check-row" key={value}><input type="radio" name="rating" checked={rating === value} onChange={() => update("rating", String(value))} /><span className="stars">{"★".repeat(value)}</span> ขึ้นไป</label>)}
        <label className="check-row"><input type="checkbox" checked={inStock} onChange={(event) => update("stock", event.target.checked ? "1" : "")} />เฉพาะสินค้ามีสต็อก</label>
        <Button variant="ghost" onClick={clearAll}><Zap size={16} /> ล้างตัวกรอง</Button>
      </aside>
      <div className="results">
        <div className="result-tools"><b>พบ {results.length} รายการ</b><select value={sort} onChange={(event) => update("sort", event.target.value)}><option value="relevant">ตรงที่สุด</option><option value="low">ราคาต่ำสุด</option><option value="high">ราคาสูงสุด</option><option value="rating">คะแนนสูงสุด</option></select></div>
        {chips.length > 0 && <div className="filter-chips">{chips.map((chip) => <button key={chip.label} onClick={chip.clear}>{chip.label} <span>×</span></button>)}<button className="clear-chip" onClick={clearAll}>ล้างทั้งหมด</button></div>}
        {results.length ? <><div className="product-grid four">{visibleResults.map((product) => <ProductCard product={product} key={product.id} />)}</div>{pageCount > 1 && <div className="pagination"><Button variant="secondary" disabled={page <= 1} onClick={() => update("page", String(page - 1))}>ก่อนหน้า</Button><span>หน้า {Math.min(page, pageCount)} จาก {pageCount}</span><Button variant="secondary" disabled={page >= pageCount} onClick={() => update("page", String(page + 1))}>ถัดไป</Button></div>}</> : <Empty title="ไม่พบสินค้าที่ตรงกับตัวกรอง" text="ลองล้างตัวกรองหรือปรับช่วงราคาเพื่อดูสินค้าเพิ่มเติม" />}
      </div>
    </div>
  </div>;
}

function SocialPicker({ provider, onClose, onPick }: { provider: "Google" | "Facebook"; onClose: () => void; onPick: (email: string, name: string) => void }) {
  const accounts = provider === "Google"
    ? [["demo.google@gmail.com", "Tech Demo"], ["new.user@gmail.com", "ผู้ใช้ใหม่"]]
    : [["demo.facebook@demo.com", "Nattawut Demo"], ["new.facebook@demo.com", "สมาชิกใหม่"]];
  return <Modal title={`ดำเนินการต่อด้วย ${provider}`} onClose={onClose}>
    <p className="muted">เลือกบัญชีเดโมเพื่อดำเนินการต่อ</p>
    <div className="social-accounts">{accounts.map(([email, name]) => <button key={email} onClick={() => onPick(email, name)}><span>{provider === "Google" ? "G" : "f"}</span><div><b>{name}</b><small>{email}</small></div></button>)}</div>
  </Modal>;
}

function SocialButtons({ onSelect }: { onSelect: (provider: "Google" | "Facebook") => void }) {
  return <><div className="divider">หรือ</div><div className="social-buttons">
    <Button variant="secondary" onClick={() => onSelect("Google")}><span className="social-mark google">G</span> ดำเนินการต่อด้วย Google</Button>
    <Button variant="secondary" onClick={() => onSelect("Facebook")}><span className="social-mark facebook">f</span> ดำเนินการต่อด้วย Facebook</Button>
  </div></>;
}

export function EnhancedAuth({ mode }: { mode: "login" | "register" | "forgot" }) {
  const store = useStore(); const navigate = useNavigate();
  const [role, setRole] = useState<"customer" | "seller" | "transporter">("customer");
  const [email, setEmail] = useState(""); const [name, setName] = useState(""); const [password, setPassword] = useState("");
  const [code, setCode] = useState(""); const [error, setError] = useState(""); const [verify, setVerify] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]); const [seconds, setSeconds] = useState(60);
  const [social, setSocial] = useState<"Google" | "Facebook" | null>(null); const [socialPending, setSocialPending] = useState<{ email: string; name: string } | null>(null);
  const [forgotStep, setForgotStep] = useState(1);
  useEffect(() => {
    if ((!verify && mode !== "forgot") || seconds <= 0) return;
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [verify, forgotStep, seconds, mode]);
  const redirect = (selectedRole = role) => navigate(selectedRole === "customer" ? "/" : `/${selectedRole}/dashboard`);
  const validateRoleCode = () => role === "customer" || code === (role === "seller" ? "SELLER2026" : "TRANS2026");
  const submitRegister = () => {
    if (!email || !password || !name) return setError("กรอกข้อมูลไม่ถูกต้อง กรุณากรอกใหม่อีกครั้ง");
    if (!validateRoleCode()) return setError("Code ไม่ถูกต้อง");
    setError(""); setVerify(true); setSeconds(60);
  };
  const verifyOtp = () => {
    if (otp.join("") !== "123456") return setError("รหัส OTP ไม่ถูกต้อง");
    store.login(socialPending?.email || email, role, socialPending?.name || name);
    store.toast("ยืนยันอีเมลและสร้างบัญชีสำเร็จ");
    navigate(role === "seller" ? "/seller/register" : role === "transporter" ? "/transporter/dashboard" : "/");
  };
  const socialPick = (pickedEmail: string, pickedName: string) => {
    setSocial(null);
    const existing = pickedEmail.startsWith("demo.");
    if (mode === "login" && existing) { store.login(pickedEmail, "customer", pickedName); navigate("/"); }
    else { setSocialPending({ email: pickedEmail, name: pickedName }); setEmail(pickedEmail); setName(pickedName); setRole("customer"); setVerify(false); }
  };
  const demo = (selectedRole: typeof role) => {
    const account = selectedRole === "customer" ? "customer@demo.com" : selectedRole === "seller" ? "seller@demo.com" : "transporter@demo.com";
    store.login(account, selectedRole); redirect(selectedRole);
  };
  return <div className="auth-page">
    <div className="auth-brand"><img src="/brand/logo-stacked.svg" /><h1>เปรียบเทียบราคาเทคโนโลยี<br />จากทุกร้านในที่เดียว</h1><p>ค้นหา เปรียบเทียบ และเลือกซื้ออุปกรณ์เทคโนโลยีอย่างมั่นใจ</p><div><span><Shield /> ราคาโปร่งใส</span><span><Shield /> ร้านค้าที่เชื่อถือได้</span><span><Bot /> AI ช่วยเลือก</span></div></div>
    <div className="auth-side"><div className="auth-card">
      {mode === "login" && !socialPending && <><h1>ยินดีต้อนรับกลับ</h1><p>เข้าสู่ระบบเพื่อจัดการคำสั่งซื้อของคุณ</p><label>อีเมล<Input value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>รหัสผ่าน<Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>{error && <div className="form-error">{error}</div>}<div className="auth-links"><label><input type="checkbox" /> จดจำฉัน</label><Link to="/forgot-password">ลืมรหัสผ่าน?</Link></div><Button size="l" className="full" onClick={() => { if (!email || !password) return setError("กรอกข้อมูลไม่ถูกต้อง กรุณากรอกใหม่อีกครั้ง"); store.login(email); navigate(email === "seller@demo.com" ? "/seller/dashboard" : email === "transporter@demo.com" ? "/transporter/dashboard" : "/"); }}>เข้าสู่ระบบ</Button><SocialButtons onSelect={setSocial} /><div className="divider">บัญชีเดโม</div><div className="demo-logins"><Button variant="secondary" onClick={() => demo("customer")}>Customer</Button><Button variant="secondary" onClick={() => demo("seller")}>Seller</Button><Button variant="secondary" onClick={() => demo("transporter")}>Transporter</Button></div><p className="auth-bottom">ยังไม่มีบัญชี? <Link to="/register">สมัครสมาชิก</Link></p></>}
      {mode === "register" && !verify && <><h1>สร้างบัญชี Tech-Ecommerce</h1><p>เลือกประเภทบัญชีและยืนยันอีเมล</p><div className="role-grid">{[["customer", "ลูกค้า", User], ["seller", "ผู้ขาย", Store], ["transporter", "ขนส่ง", Truck]].map(([value, label, Icon]) => { const RoleIcon = Icon ?? Box; return <button className={role === value ? "active" : ""} onClick={() => setRole(value as typeof role)} key={value as string}><RoleIcon /><b>{label as string}</b></button>; })}</div><label>ชื่อ - นามสกุล<Input value={name} onChange={(event) => setName(event.target.value)} /></label><label>อีเมล<Input value={email} onChange={(event) => setEmail(event.target.value)} /></label><label>รหัสผ่าน<Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>{role !== "customer" && <label>รหัสยืนยันบทบาท (Code)<Input value={code} onChange={(event) => setCode(event.target.value)} placeholder={role === "seller" ? "SELLER2026" : "TRANS2026"} /></label>}{error && <div className="form-error">{error}</div>}<Button size="l" className="full" onClick={submitRegister}>สมัครสมาชิก</Button><SocialButtons onSelect={setSocial} /><p className="auth-bottom">มีบัญชีแล้ว? <Link to="/login">เข้าสู่ระบบ</Link></p></>}
      {mode === "login" && socialPending && !verify && <><h1>เลือกประเภทบัญชี</h1><p>บัญชีใหม่จาก Social Login ต้องเลือกบทบาทก่อน</p><div className="role-grid">{[["customer", "ลูกค้า", User], ["seller", "ผู้ขาย", Store], ["transporter", "ขนส่ง", Truck]].map(([value, label, Icon]) => { const RoleIcon = Icon ?? Box; return <button className={role === value ? "active" : ""} onClick={() => setRole(value as typeof role)} key={value as string}><RoleIcon /><b>{label as string}</b></button>; })}</div>{role !== "customer" && <label>รหัสยืนยันบทบาท (Code)<Input value={code} onChange={(event) => setCode(event.target.value)} /></label>}{error && <div className="form-error">{error}</div>}<Button size="l" className="full" onClick={() => { if (!validateRoleCode()) return setError("Code ไม่ถูกต้อง"); setVerify(true); }}>ดำเนินการต่อ</Button></>}
      {(verify || (mode === "register" && verify)) && <><h1>ยืนยันอีเมล</h1><p>กรอกรหัส OTP 6 หลักที่ส่งไปยัง {socialPending?.email || email}</p><div className="otp-inputs">{otp.map((value, index) => <input key={index} inputMode="numeric" maxLength={1} value={value} onChange={(event) => { const next = [...otp]; next[index] = event.target.value.replace(/\D/g, ""); setOtp(next); }} />)}</div>{error && <div className="form-error">{error}</div>}<Button size="l" className="full" onClick={verifyOtp}>ยืนยันรหัส OTP</Button><button className="resend" disabled={seconds > 0} onClick={() => { setSeconds(60); setError(""); store.toast("ส่งรหัส OTP ใหม่แล้ว"); }}>{seconds > 0 ? `ส่งรหัสใหม่ได้ใน ${seconds} วินาที` : "ส่งรหัสใหม่"}</button><small className="demo-otp">Demo OTP: 123456</small></>}
      {mode === "forgot" && <><h1>รีเซ็ตรหัสผ่าน</h1><p>ขั้นตอนที่ {forgotStep} จาก 4</p>{forgotStep === 1 && <label>อีเมล<Input value={email} onChange={(event) => setEmail(event.target.value)} /></label>}{forgotStep === 2 && <><div className="otp-inputs">{otp.map((value, index) => <input key={index} maxLength={1} value={value} onChange={(event) => { const next = [...otp]; next[index] = event.target.value; setOtp(next); }} />)}</div><button className="resend" disabled={seconds > 0} onClick={() => { setSeconds(60); store.toast("ส่งรหัส OTP ใหม่แล้ว"); }}>{seconds > 0 ? `ส่งรหัสใหม่ได้ใน ${seconds} วินาที` : "ส่งรหัสใหม่"}</button><small className="demo-otp">Demo OTP: 123456</small></>}{forgotStep === 3 && <><label>รหัสผ่านใหม่<Input type="password" /></label><label>ยืนยันรหัสผ่าน<Input type="password" /></label></>}{forgotStep === 4 && <div className="forgot-success"><Shield /><h2>เปลี่ยนรหัสผ่านสำเร็จ</h2></div>}{error && <div className="form-error">{error}</div>}<Button className="full" size="l" onClick={() => { if (forgotStep === 2 && otp.join("") !== "123456") return setError("รหัส OTP ไม่ถูกต้อง"); if (forgotStep < 4) { setError(""); setForgotStep(forgotStep + 1); if (forgotStep === 1) setSeconds(60); } else navigate("/login"); }}>{forgotStep === 4 ? "ไปหน้าเข้าสู่ระบบ" : "ดำเนินการต่อ"}</Button></>}
    </div></div>
    {social && <SocialPicker provider={social} onClose={() => setSocial(null)} onPick={socialPick} />}
  </div>;
}

export function ReviewsPanel({ productId }: { productId: string }) {
  const { reviews } = useStore(); const [sort, setSort] = useState("new"); const [limit, setLimit] = useState(4);
  const list = reviews.filter((review) => review.productId === productId);
  const sorted = [...list].sort((a, b) => sort === "rating" ? b.rating - a.rating : +new Date(b.date) - +new Date(a.date));
  const average = list.length ? list.reduce((sum, review) => sum + review.rating, 0) / list.length : 0;
  return <div className="reviews-panel"><div className="review-summary"><div><strong>{average.toFixed(1)}</strong><Rating value={Number(average.toFixed(1))} /><span>{list.length} รีวิวจากผู้ซื้อจริง</span></div><div className="distribution">{[5,4,3,2,1].map((star) => { const count = list.filter((review) => review.rating === star).length; return <div key={star}><span>{star} ★</span><i><b style={{ width: `${list.length ? count / list.length * 100 : 0}%` }} /></i><small>{count}</small></div>; })}</div></div>
    <div className="review-toolbar"><h3>รีวิวทั้งหมด</h3><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="new">ใหม่สุด</option><option value="rating">คะแนนสูงสุด</option></select></div>
    <div className="review-list">{sorted.slice(0, limit).map((review) => <ReviewCard review={review} key={review.id} />)}</div>
    {limit < sorted.length && <Button variant="secondary" onClick={() => setLimit(limit + 4)}>ดูเพิ่มเติม</Button>}
  </div>;
}

function ReviewCard({ review, sellerActions = false }: { review: Review; sellerActions?: boolean }) {
  const store = useStore(); const [replying, setReplying] = useState(false); const [reply, setReply] = useState("");
  return <article className="review-card"><div className="review-card-head"><span className="review-avatar"><User /></span><div><b>{review.user}</b><Rating value={review.rating} /><small>{new Date(review.date).toLocaleDateString("th-TH")}</small></div>{review.verified && <Badge tone="green"><Shield size={13} /> ซื้อแล้วจริง</Badge>}</div><div className="sub-ratings"><span>คุณภาพ {review.quality}/5</span><span>จัดส่ง {review.delivery}/5</span><span>บริการร้าน {review.service}/5</span></div><p>{review.text}</p>{review.images.length > 0 && <div className="review-images">{review.images.map((image) => <img src={image} key={image} />)}</div>}{review.sellerReply && <div className="seller-reply"><b>Tech Shop ตอบกลับ</b><p>{review.sellerReply}</p></div>}{sellerActions && !review.sellerReply && <Button size="s" variant="secondary" onClick={() => setReplying(true)}><MessageCircle /> ตอบกลับ</Button>}{replying && <div className="reply-form"><Input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="พิมพ์คำตอบจากร้าน..." /><Button onClick={() => { if (!reply.trim()) return; store.replyReview(review.id, reply); setReplying(false); store.toast("ตอบกลับรีวิวแล้ว"); }}>ส่งคำตอบ</Button></div>}</article>;
}

function ReviewModal({ order, productId, existing, onClose }: { order: Order; productId: string; existing?: Review; onClose: () => void }) {
  const store = useStore(); const [rating, setRating] = useState(existing?.rating || 5);
  const [quality, setQuality] = useState(existing?.quality || 5); const [delivery, setDelivery] = useState(existing?.delivery || 5); const [service, setService] = useState(existing?.service || 5); const [text, setText] = useState(existing?.text || "");
  const [images, setImages] = useState(existing?.images || []);
  const Stars = ({ value, set }: { value: number; set: (value: number) => void }) => <span className="rating-input">{[1,2,3,4,5].map((star) => <button onClick={() => set(star)} key={star}><Star fill={star <= value ? "currentColor" : "none"} /></button>)}</span>;
  return <Modal title={existing ? "แก้ไขรีวิว" : "เขียนรีวิวสินค้า"} onClose={onClose}>
    <p className="muted">{store.products.find((product) => product.id === productId)?.name}</p>
    <label>คะแนนโดยรวม<Stars value={rating} set={setRating} /></label>
    <div className="review-detail-grid"><label>คุณภาพ<Stars value={quality} set={setQuality} /></label><label>การจัดส่ง<Stars value={delivery} set={setDelivery} /></label><label>บริการร้านค้า<Stars value={service} set={setService} /></label></div>
    <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="เล่าประสบการณ์การใช้งานสินค้า..." />
    {images.length > 0 && <div className="review-images">{images.map((image) => <img src={image} key={image} />)}</div>}<label className="upload-box"><Package /><span>เพิ่มรูปภาพ</span><input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setImages((current) => [...current, String(reader.result)]); reader.readAsDataURL(file); }} /></label>
    <div className="modal-actions"><Button variant="ghost" onClick={onClose}>ยกเลิก</Button><Button onClick={() => { if (!text.trim()) return store.toast("กรุณาเขียนรายละเอียดรีวิว"); if (existing) store.updateReview(existing.id, { rating, quality, delivery, service, text, images }); else store.addReview(order.id, productId, rating, text, { quality, delivery, service, images }); store.toast("บันทึกรีวิวแล้ว"); onClose(); }}>ส่งรีวิว</Button></div>
  </Modal>;
}

export function OrderReviewActions({ order, productId }: { order: Order; productId: string }) {
  const store = useStore(); const [editing, setEditing] = useState(false);
  const existing = store.reviews.find((review) => review.orderId === order.id && review.productId === productId);
  if (order.status !== "DELIVERED" || !order.received) return null;
  return <div className="order-review-actions">
    {existing ? <><div className="review-inline-summary"><Rating value={existing.rating} /><span>{existing.text}</span></div><div className="inline-actions"><Button size="s" variant="secondary" onClick={() => setEditing(true)}>แก้ไขรีวิว</Button><Button size="s" variant="ghost" onClick={() => { if (window.confirm("ยืนยันการลบรีวิวนี้?")) store.deleteReview(existing.id); }}>ลบรีวิว</Button></div></> : <Button size="s" onClick={() => setEditing(true)}>เขียนรีวิว</Button>}
    {editing && <ReviewModal order={order} productId={productId} existing={existing} onClose={() => setEditing(false)} />}
  </div>;
}

const profileSections = [
  ["info", "ข้อมูลส่วนตัว"], ["orders", "ประวัติการสั่งซื้อ"], ["wishlist", "รายการโปรด"],
  ["addresses", "ที่อยู่จัดส่ง"], ["payments", "ช่องทางชำระเงิน"], ["settings", "ตั้งค่าบัญชี"],
];

export function ProfileHub() {
  const { section = "info" } = useParams(); const store = useStore(); const navigate = useNavigate();
  const [name, setName] = useState(store.user?.name || "ณัฐวุฒิ ใจดี"); const [addressModal, setAddressModal] = useState<Address | null | "new">(null);
  const [reviewing, setReviewing] = useState<{ order: Order; productId: string; existing?: Review } | null>(null);
  const customerOrders = store.orders.filter((order) => order.userEmail === (store.user?.email || "customer@demo.com"));
  return <div className="content-section"><SectionTitle title="บัญชีของฉัน" /><div className="profile-layout">
    <aside><div className="profile-avatar"><User /></div><b>{name}</b><span>{store.user?.email || "customer@demo.com"}</span>{profileSections.map(([key, label]) => <Link className={section === key ? "active" : ""} to={`/profile/${key}`} key={key}>{label}</Link>)}<Link to="/orders">ตรวจสอบสถานะสินค้า</Link></aside>
    <div className="profile-panel">
      {section === "info" && <><h2>ข้อมูลส่วนตัว</h2><p>จัดการข้อมูลส่วนตัวและข้อมูลติดต่อ</p><div className="form-grid"><label>ชื่อ - นามสกุล<Input value={name} onChange={(event) => setName(event.target.value)} /></label><label>อีเมล<Input value={store.user?.email || "customer@demo.com"} disabled /></label><label>เบอร์โทรศัพท์<Input defaultValue="089-123-4567" /></label><label>วันเกิด<Input type="date" defaultValue="1995-08-15" /></label></div><Button onClick={() => store.toast("บันทึกข้อมูลส่วนตัวแล้ว")}>บันทึกการเปลี่ยนแปลง</Button></>}
      {section === "orders" && <OrderHistory orders={customerOrders} onReview={(order, productId, existing) => setReviewing({ order, productId, existing })} />}
      {section === "wishlist" && <><h2>รายการโปรด</h2><div className="profile-product-list">{store.wishlist.map((id) => { const product = store.products.find((item) => item.id === id); return product ? <ProductCard product={product} key={id} /> : null; })}</div></>}
      {section === "addresses" && <><div className="panel-title"><div><h2>ที่อยู่จัดส่ง</h2><p>เพิ่ม แก้ไข และเลือกที่อยู่เริ่มต้น</p></div><Button onClick={() => setAddressModal("new")}>เพิ่มที่อยู่</Button></div>{store.addresses.map((address) => <div className="address-card" key={address.id}><Store /><div><b>{address.label} {address.isDefault && <Badge tone="blue">ค่าเริ่มต้น</Badge>}</b><p>{address.recipient} · {address.phone}</p><p>{address.address}</p></div><Button variant="ghost" onClick={() => setAddressModal(address)}><Pencil /></Button><Button variant="ghost" onClick={() => store.deleteAddress(address.id)}><Trash2 /></Button></div>)}</>}
      {section === "payments" && <><div className="panel-title"><div><h2>ช่องทางชำระเงิน</h2><p>บัตรและบัญชีที่บันทึกไว้</p></div><Button onClick={() => store.savePayment({ type: "card", label: "Mastercard", detail: "•••• 5555" })}>เพิ่มช่องทาง</Button></div>{store.payments.map((payment) => <div className="address-card" key={payment.id}><Wallet /><div><b>{payment.label}</b><p>{payment.detail}</p></div><Button variant="ghost" onClick={() => store.deletePayment(payment.id)}><Trash2 /></Button></div>)}</>}
      {section === "settings" && <><h2>ตั้งค่าบัญชี</h2><div className="settings-list"><label>รหัสผ่านใหม่<Input type="password" placeholder="อย่างน้อย 6 ตัวอักษร" /></label><label className="toggle-row">แจ้งเตือนสถานะคำสั่งซื้อ<input type="checkbox" defaultChecked /></label><label className="toggle-row">ข่าวสารและโปรโมชั่น<input type="checkbox" /></label><label>ภาษา<select defaultValue="th"><option value="th">ไทย</option><option value="en">English</option></select></label><Button onClick={() => store.toast("บันทึกการตั้งค่าแล้ว")}>บันทึกการตั้งค่า</Button><Button variant="danger" onClick={() => { store.logout(); navigate("/login"); }}>ออกจากระบบ</Button></div></>}
    </div>
  </div>{addressModal && <AddressModal value={addressModal === "new" ? undefined : addressModal} onClose={() => setAddressModal(null)} />}{reviewing && <ReviewModal {...reviewing} onClose={() => setReviewing(null)} />}</div>;
}

function AddressModal({ value, onClose }: { value?: Address; onClose: () => void }) {
  const store = useStore(); const [form, setForm] = useState({ label: value?.label || "บ้าน", recipient: value?.recipient || "", phone: value?.phone || "", address: value?.address || "", isDefault: value?.isDefault || false });
  return <Modal title={value ? "แก้ไขที่อยู่" : "เพิ่มที่อยู่"} onClose={onClose}><div className="form-stack"><label>ชื่อที่อยู่<Input value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} /></label><label>ชื่อผู้รับ<Input value={form.recipient} onChange={(event) => setForm({ ...form, recipient: event.target.value })} /></label><label>เบอร์โทร<Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>ที่อยู่<textarea value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label><label className="check-row"><input type="checkbox" checked={form.isDefault} onChange={(event) => setForm({ ...form, isDefault: event.target.checked })} />ตั้งเป็นค่าเริ่มต้น</label></div><div className="modal-actions"><Button variant="ghost" onClick={onClose}>ยกเลิก</Button><Button onClick={() => { if (!form.recipient || !form.address) return store.toast("กรุณากรอกข้อมูลให้ครบ"); store.saveAddress({ ...form, id: value?.id }); store.toast("บันทึกที่อยู่แล้ว"); onClose(); }}>บันทึก</Button></div></Modal>;
}

function OrderHistory({ orders, onReview }: { orders: Order[]; onReview: (order: Order, productId: string, existing?: Review) => void }) {
  const store = useStore(); const [status, setStatus] = useState("all");
  const filtered = orders.filter((order) => status === "all" || order.status === status);
  return <><h2>ประวัติการสั่งซื้อ</h2><div className="tabs compact-tabs">{[["all", "ทั้งหมด"], ["CREATED", "รอชำระ"], ["STORE_PREPARING", "กำลังเตรียม"], ["IN_TRANSIT", "กำลังส่ง"], ["DELIVERED", "สำเร็จ"]].map(([key,label]) => <button className={status === key ? "active" : ""} onClick={() => setStatus(key)} key={key}>{label}</button>)}</div><div className="order-list">{filtered.map((order) => <div className="order-card" key={order.id}><div className="order-head"><div><b>#{order.id} · {getStore(order.storeId).name}</b><span>{new Date(order.createdAt).toLocaleDateString("th-TH")}</span></div><StatusPill status={order.status} /></div><OrderProgress order={order} />{order.items.map((item) => { const product = store.products.find((value) => value.id === item.productId); return product && <div className="order-product" key={item.productId}><img src={product.image} /><div><b>{product.name}</b><span>จำนวน {item.quantity}</span><OrderReviewActions order={order} productId={item.productId} /></div><strong>{money(order.total)}</strong></div>})}<div className="order-actions"><Link to={`/orders/${order.id}`}><Button variant="secondary">ดูรายละเอียด</Button></Link><Link to={`/orders/${order.id}/tracking`}><Button variant="ghost"><Truck /> ติดตามสถานะ</Button></Link>{order.status === "DELIVERED" && !order.received && <Button onClick={() => store.confirmReceipt(order.id)}>ยืนยันรับสินค้า</Button>}</div></div>)}</div></>;
}

export function TrackingPage() {
  const { id = "" } = useParams(); const store = useStore(); const order = store.orders.find((item) => item.id === id);
  if (!order) return <Navigate to="/orders" />;
  return <div className="content-section"><div className="order-detail-head"><div><Link to="/orders" className="back-link">← กลับไปคำสั่งซื้อ</Link><h1>ติดตามสถานะสินค้า</h1><p>#{order.id}</p></div><StatusPill status={order.status} /></div><div className="tracking-layout"><OrderTimeline order={order} /><aside className="tracking-side"><div className="info-card"><h3><Package /> ข้อมูลพัสดุ</h3><p><span>เลขพัสดุ</span><b>{order.tracking || "รอสร้างเลขพัสดุ"}</b></p><p><span>บริษัทขนส่ง</span><b>{order.transporter || "รอร้านค้าเลือก"}</b></p><p><span>กำหนดถึง</span><b>{order.eta || "ภายใน 2-3 วัน"}</b></p></div><div className="info-card"><h3><Store /> ที่อยู่จัดส่ง</h3><p>{order.address}</p></div><div className="info-card"><h3><ShoppingBag /> สินค้า</h3>{order.items.map((item) => <div className="tracking-product-review" key={item.productId}><p>{store.products.find((product) => product.id === item.productId)?.name}</p><OrderReviewActions order={order} productId={item.productId} /></div>)}</div>{order.status === "DELIVERED" && !order.received && <Button onClick={() => store.confirmReceipt(order.id)}>ยืนยันรับสินค้า</Button>}{order.status === "DELIVERY_FAILED" && <Badge tone="red">ไม่พบผู้รับ / ติดต่อไม่ได้</Badge>}</aside></div></div>;
}

type ProductFormState = { id?: string; name: string; category: string; brand: string; price: number; stock: number; image: string; description: string; warranty: number; specs: { key: string; value: string }[] };
const emptyProduct: ProductFormState = { name: "", category: "GPU", brand: "", price: 0, stock: 0, image: "", description: "", warranty: 3, specs: [{ key: "รุ่น", value: "" }] };

function ProductModal({ product, onClose }: { product?: Product; onClose: () => void }) {
  const store = useStore(); const offer = product?.offers.find((item) => item.storeId === "tech-shop");
  const [form, setForm] = useState<ProductFormState>(product ? { id: product.id, name: product.name, category: product.category, brand: product.brand, price: offer?.price || lowest(product), stock: offer?.stock || 0, image: product.image, description: product.description, warranty: offer?.warranty || 3, specs: Object.entries(product.specs).map(([key,value]) => ({ key, value })) } : emptyProduct);
  const [error, setError] = useState("");
  const save = () => {
    if (!form.name || !form.brand || form.price <= 0 || form.stock < 0) return setError("กรอกข้อมูลไม่ถูกต้อง กรุณากรอกใหม่อีกครั้ง");
    const duplicate = store.products.some((item) => item.id !== form.id && item.name.toLowerCase() === form.name.toLowerCase());
    if (duplicate) return setError("ข้อมูลซ้ำ");
    store.saveProduct({ ...form, specs: Object.fromEntries(form.specs.filter((item) => item.key).map((item) => [item.key, item.value])) }); onClose();
  };
  return <Modal title={product ? "แก้ไขสินค้า" : "เพิ่มสินค้า"} onClose={onClose} wide><div className="product-form-grid"><label>ชื่อสินค้า<Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>หมวดหมู่<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categoryKeys.map((key) => <option value={key} key={key}>{categoryLabels[key]}</option>)}</select></label><label>แบรนด์<Input value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} /></label><label>ราคา<Input type="number" value={form.price} onChange={(event) => setForm({ ...form, price: Number(event.target.value) })} /></label><label>สต็อก<Input type="number" value={form.stock} onChange={(event) => setForm({ ...form, stock: Number(event.target.value) })} /></label><label>รับประกัน (ปี)<Input type="number" value={form.warranty} onChange={(event) => setForm({ ...form, warranty: Number(event.target.value) })} /></label><label className="full-field">รูปภาพ URL / อัปโหลด<Input value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="https://..." /><input type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setForm((current) => ({ ...current, image: String(reader.result) })); reader.readAsDataURL(file); }} /></label><label className="full-field">รายละเอียด<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><div className="full-field"><b>สเปกสินค้า</b>{form.specs.map((spec,index) => <div className="spec-input-row" key={index}><Input value={spec.key} onChange={(event) => setForm({ ...form, specs: form.specs.map((item,i) => i === index ? { ...item, key: event.target.value } : item) })} placeholder="หัวข้อ" /><Input value={spec.value} onChange={(event) => setForm({ ...form, specs: form.specs.map((item,i) => i === index ? { ...item, value: event.target.value } : item) })} placeholder="ค่า" /></div>)}<Button size="s" variant="secondary" onClick={() => setForm({ ...form, specs: [...form.specs, { key: "", value: "" }] })}>เพิ่มแถวสเปก</Button></div></div>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><Button variant="ghost" onClick={onClose}>ยกเลิก</Button><Button onClick={save}>บันทึกสินค้า</Button></div></Modal>;
}

export function SellerProductsPage() {
  const store = useStore(); const [search, setSearch] = useState(""); const [category, setCategory] = useState(""); const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<Product | "new" | null>(null); const [deleting, setDeleting] = useState<Product | null>(null); const [reviewProduct, setReviewProduct] = useState<Product | null>(null);
  const list = store.products.filter((product) => product.offers.some((offer) => offer.storeId === "tech-shop") && (!search || product.name.toLowerCase().includes(search.toLowerCase())) && (!category || product.category === category) && (!status || (status === "active" ? !product.hidden : product.hidden)));
  return <div><PageHeader title="จัดการสินค้า" text={`${list.length} รายการในร้านของคุณ`} actions={<><Button variant="secondary" onClick={() => store.toast("อัปโหลด Excel สำเร็จ พร้อมตัวอย่าง 3 รายการ")}><Package /> Import Excel</Button><Button onClick={() => setEditing("new")}><Package /> เพิ่มสินค้า</Button></>} /><div className="data-table"><div className="table-tools"><div className="field-icon"><Search /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาสินค้า..." /></div><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">ทุกหมวดหมู่</option>{categoryKeys.map((key) => <option value={key} key={key}>{categoryLabels[key]}</option>)}</select><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">ทุกสถานะ</option><option value="active">พร้อมขาย</option><option value="hidden">ซ่อนอยู่</option></select></div><div className="table-row product-table-head"><span>สินค้า</span><span>หมวดหมู่</span><span>ราคา / สต็อก</span><span>รีวิว</span><span>สถานะ</span><span>จัดการ</span></div>{list.map((product) => { const offer = product.offers.find((item) => item.storeId === "tech-shop")!; const reviews = store.reviews.filter((review) => review.productId === product.id); return <div className="table-row product-table-head" key={product.id}><span className="table-product"><img src={product.image} /><b>{product.name}</b></span><span>{categoryLabels[product.category] || product.category}</span><span><b>{money(offer.price)}</b><small>{offer.stock} ชิ้น</small></span><button className="rating-link" onClick={() => setReviewProduct(product)}><Star fill="currentColor" /> {product.rating || "—"} ({reviews.length})</button><Badge tone={product.hidden ? "red" : offer.stock < 5 ? "amber" : "green"}>{product.hidden ? "ซ่อนอยู่" : offer.stock < 5 ? "สต็อกต่ำ" : "พร้อมขาย"}</Badge><span className="row-actions"><button title="แก้ไข" onClick={() => setEditing(product)}><Pencil /></button><button title="ลบ" className="danger-icon" onClick={() => setDeleting(product)}><Trash2 /></button></span></div>; })}</div>
    {editing && <ProductModal product={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    {deleting && <Modal title="ยืนยันการลบสินค้า" onClose={() => setDeleting(null)}><p>ต้องการลบ <b>{deleting.name}</b> หรือไม่?</p><div className="form-error">การลบไม่สามารถย้อนกลับได้ หากมีออเดอร์เปิดอยู่ ระบบจะซ่อนสินค้าแทน</div><div className="modal-actions"><Button variant="ghost" onClick={() => setDeleting(null)}>ยกเลิก</Button><Button variant="danger" onClick={() => { store.deleteProduct(deleting.id); setDeleting(null); }}>ลบสินค้า</Button></div></Modal>}
    {reviewProduct && <Modal title={`รีวิว ${reviewProduct.name}`} onClose={() => setReviewProduct(null)} wide><ReviewsPanel productId={reviewProduct.id} /></Modal>}
  </div>;
}

export function SellerReviewsPage() {
  const store = useStore(); const [product, setProduct] = useState(""); const [stars, setStars] = useState(0);
  const techProducts = store.products.filter((item) => item.offers.some((offer) => offer.storeId === "tech-shop"));
  const list = store.reviews.filter((review) => review.storeId === "tech-shop" && (!product || review.productId === product) && (!stars || review.rating === stars));
  const average = list.length ? list.reduce((sum, review) => sum + review.rating, 0) / list.length : 0;
  return <div><PageHeader title="รีวิวร้านค้า" text="ความคิดเห็นจากลูกค้าที่ซื้อจริง" /><div className="seller-review-summary"><div><span>คะแนนร้าน</span><strong>{average.toFixed(1)}</strong><Rating value={Number(average.toFixed(1))} count={list.length} /></div><select value={product} onChange={(event) => setProduct(event.target.value)}><option value="">สินค้าทั้งหมด</option>{techProducts.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select><select value={stars} onChange={(event) => setStars(Number(event.target.value))}><option value="0">ทุกคะแนน</option>{[5,4,3,2,1].map((value) => <option value={value} key={value}>{value} ดาว</option>)}</select></div><div className="review-list">{list.map((review) => <div key={review.id}><div className="review-product-label">{store.products.find((item) => item.id === review.productId)?.name}</div><ReviewCard review={review} sellerActions /></div>)}</div></div>;
}

export function SellerCustomerChatPage() {
  const store = useStore();
  const customers = [...new Map(store.chats.filter((chat) => chat.storeId === "tech-shop").map((chat) => [chat.customerEmail, chat.customerName])).entries()];
  const [selected, setSelected] = useState(customers[0]?.[0] || "customer@demo.com");
  const [text, setText] = useState("");
  const messages = store.chats.filter((chat) => chat.storeId === "tech-shop" && chat.customerEmail === selected);
  return <div className="seller-chat"><aside><h3>ข้อความจากลูกค้า</h3>{customers.map(([email,name]) => {
    const thread = store.chats.filter((chat) => chat.customerEmail === email); const last = thread.at(-1);
    const unread = thread.filter((chat) => chat.from === "customer" && chat.unread).length;
    return <button className={selected === email ? "active" : ""} onClick={() => setSelected(email)} key={email}><span className="chat-person"><User /></span><span><b>{name}</b><small>{last?.text}</small></span><time>{last?.at}</time>{unread > 0 && <i>{unread}</i>}</button>;
  })}</aside><div className="seller-thread"><div className="thread-head"><span className="chat-person"><User /></span><div><b>{customers.find(([email]) => email === selected)?.[1]}</b><span><i /> ออนไลน์</span></div></div><div className="thread-messages">{messages.map((message,index) => <div className={`thread-bubble ${message.from === "seller" ? "mine" : ""}`} key={index}><span>{message.text}</span><small>{message.at}</small></div>)}</div><form onSubmit={(event) => { event.preventDefault(); if (!text.trim()) return; store.sendChat("tech-shop", "seller", text, selected); setText(""); }}><Button type="button" variant="ghost" onClick={() => store.toast("เลือกไฟล์รูปภาพแล้ว")}><Package /></Button><Input value={text} onChange={(event) => setText(event.target.value)} placeholder="ตอบกลับลูกค้า..." /><Button><MessageCircle /></Button></form></div></div>;
}

export function SellerRegisterPage() {
  const store = useStore(); const navigate = useNavigate(); const shop = store.shops.find((item) => item.id === "tech-shop")!; const [success, setSuccess] = useState(shop.registrationStatus === "pending"); const [error, setError] = useState("");
  const [form, setForm] = useState({ name: shop.registrationStatus === "unregistered" ? "" : shop.name, description: shop.registrationStatus === "unregistered" ? "" : shop.description, phone: shop.registrationStatus === "unregistered" ? "" : shop.phone || "", address: shop.registrationStatus === "unregistered" ? "" : shop.address || "", businessId: shop.registrationStatus === "unregistered" ? "" : shop.businessId || "" });
  const [logoReady, setLogoReady] = useState(false); const [documentReady, setDocumentReady] = useState(false);
  if (shop.registrationStatus === "approved" && !success) return <Navigate to="/seller/dashboard" replace />;
  if (success) return <div className="registration-result"><Shield /><h1>ลงทะเบียนสำเร็จ รอตรวจสอบ</h1><p>ทีมงานจะตรวจสอบข้อมูลธุรกิจและเอกสารของคุณ</p><Badge tone="amber">รอตรวจสอบ</Badge><Button onClick={() => { store.updateShop({ registrationStatus: "approved", verified: true }); store.toast("อนุมัติร้านค้าเดโมแล้ว"); navigate("/seller/dashboard"); }}>อนุมัติร้าน</Button></div>;
  return <div><PageHeader title="ลงทะเบียนร้านค้า" text="กรอกข้อมูลธุรกิจเพื่อเปิดใช้งาน Seller Center" /><div className="registration-form"><div className="form-grid"><label>ชื่อร้าน<Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>เบอร์ติดต่อ<Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label className="full-field">คำอธิบายร้าน<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><label className="full-field">ที่อยู่<Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label><label>เลขผู้เสียภาษี / นิติบุคคล<Input value={form.businessId} onChange={(event) => setForm({ ...form, businessId: event.target.value })} /></label><label>โลโก้ร้าน<input type="file" accept="image/*" onChange={(event) => setLogoReady(Boolean(event.target.files?.length))} />{logoReady && <small className="success">แนบโลโก้แล้ว</small>}</label><label className="full-field">เอกสารยืนยันธุรกิจ<input type="file" accept=".pdf,image/*" onChange={(event) => setDocumentReady(Boolean(event.target.files?.length))} />{documentReady && <small className="success">แนบเอกสารแล้ว</small>}</label></div>{error && <div className="form-error">{error}</div>}<Button size="l" onClick={() => { if (!form.name || !form.description || !form.phone || !form.address || !form.businessId || !logoReady || !documentReady) return setError("กรุณากรอกข้อมูลและแนบเอกสารให้ครบ"); store.updateShop({ ...form, registrationStatus: "pending" }); setSuccess(true); }}>ส่งข้อมูลลงทะเบียน</Button></div></div>;
}

export function SellerShopProfile() {
  const store = useStore(); const shop = store.shops.find((item) => item.id === "tech-shop")!; const [form, setForm] = useState(shop);
  return <div><PageHeader title="แก้ไขรายละเอียดร้านค้า" text="จัดการข้อมูลร้านของคุณ" /><div className="shop-profile-grid"><div className="registration-form"><label>ชื่อร้าน<Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>คำอธิบาย<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><label>เบอร์ติดต่อ<Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>ที่อยู่<Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label><label>เลขผู้เสียภาษี / นิติบุคคล<Input value={form.businessId} onChange={(event) => setForm({ ...form, businessId: event.target.value })} /></label><label>โลโก้ร้าน<input type="file" accept="image/*" /></label><label>เอกสารยืนยันร้าน<input type="file" accept=".pdf,image/*" /></label><Button onClick={() => { store.updateShop(form); store.toast("บันทึกการเปลี่ยนแปลงแล้ว"); }}>บันทึกการเปลี่ยนแปลง</Button></div><div className="shop-preview"><span>LIVE PREVIEW</span><div className="store-banner"><div className="store-banner-main"><StoreLogo id="tech-shop" /><div><h1>{form.name} <Shield /></h1><p>{form.description}</p><Rating value={form.rating} /></div></div></div><p>{form.phone}</p><p>{form.address}</p></div></div></div>;
}

const sellerTabs: [string, string, (status: OrderStatus) => boolean][] = [
  ["all", "ทั้งหมด", () => true], ["waiting", "รอยืนยัน", (status) => status === "PAID"],
  ["preparing", "กำลังเตรียม", (status) => ["STORE_RECEIVED", "STORE_PREPARING"].includes(status)],
  ["pickup", "รอขนส่ง", (status) => status === "WAITING_PICKUP"],
  ["shipping", "จัดส่งแล้ว", (status) => ["PICKED_UP", "IN_TRANSIT", "AT_SORTING_CENTER", "LEFT_SORTING_CENTER", "AT_DESTINATION_HUB", "OUT_FOR_DELIVERY"].includes(status)],
  ["done", "สำเร็จ", (status) => status === "DELIVERED"], ["cancelled", "ยกเลิก", (status) => status === "CANCELLED"],
];

export function SellerOrdersPage() {
  const store = useStore(); const [tab, setTab] = useState("all"); const [search, setSearch] = useState("");
  const rule = sellerTabs.find(([key]) => key === tab)![2];
  const list = store.orders.filter((order) => order.storeId === "tech-shop" && rule(order.status) && (!search || `${order.id} ${order.customerName}`.toLowerCase().includes(search.toLowerCase())));
  return <div><PageHeader title="คำสั่งซื้อ" text="ออเดอร์เดโมและออเดอร์ใหม่จากลูกค้าใช้ข้อมูลชุดเดียวกัน" /><div className="tabs">{sellerTabs.map(([key,label]) => <button className={tab === key ? "active" : ""} onClick={() => setTab(key)} key={key}>{label}</button>)}</div><div className="table-tools seller-order-search"><div className="field-icon"><Search /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="เลขออเดอร์หรือลูกค้า" /></div></div><div className="data-table"><div className="table-row head"><span>เลขคำสั่งซื้อ</span><span>ลูกค้า</span><span>ยอดรวม</span><span>สถานะ</span><span>วันที่</span><span>รายละเอียด</span></div>{list.map((order) => <div className="table-row" key={order.id}><b>#{order.id}</b><span>{order.customerName}</span><strong>{money(order.total)}</strong><StatusPill status={order.status} /><span>{new Date(order.createdAt).toLocaleDateString("th-TH")}</span><Link to={`/seller/orders/${order.id}`}><Button size="s" variant="secondary">ดูรายละเอียด</Button></Link></div>)}</div></div>;
}

export function SellerOrderDetailPage() {
  const { id = "" } = useParams(); const store = useStore(); const order = store.orders.find((item) => item.id === id); const [transport, setTransport] = useState("Tech Express");
  if (!order) return <Navigate to="/seller/orders" />;
  const action = order.status === "PAID" ? ["ยืนยันรับออเดอร์", "STORE_RECEIVED"] : order.status === "STORE_RECEIVED" ? ["เริ่มเตรียมสินค้า", "STORE_PREPARING"] : order.status === "STORE_PREPARING" ? ["แพ็กสินค้าเสร็จ", "WAITING_PICKUP"] : order.status === "WAITING_PICKUP" ? ["ส่งมอบให้ขนส่ง", "PICKED_UP"] : null;
  return <div><PageHeader title={`คำสั่งซื้อ #${order.id}`} text={`${order.customerName} · ${order.userEmail}`} /><div className="seller-order-detail"><div><div className="info-card"><h3>สินค้าในคำสั่งซื้อ</h3>{order.items.map((item) => { const product = store.products.find((value) => value.id === item.productId); return <div className="detail-product" key={item.productId}><img src={product?.image} /><div><b>{product?.name}</b><span>จำนวน {item.quantity}</span></div><StatusPill status={order.status} /></div>; })}</div><OrderTimeline order={order} compact /></div><aside><div className="info-card"><h3>การชำระเงิน</h3><StatusPill status={order.status === "CREATED" ? "CREATED" : "PAID"} /><p>ยอดรวม <b>{money(order.total)}</b></p></div><div className="info-card"><h3>จัดส่งถึง</h3><p>{order.customerName}</p><p>{order.address}</p><p>เลขพัสดุ: {order.tracking || "ยังไม่สร้าง"}</p></div>{action && <div className="info-card"><h3>ดำเนินการ</h3>{action[1] === "PICKED_UP" && <label>บริษัทขนส่ง<select value={transport} onChange={(event) => setTransport(event.target.value)}><option>Tech Express</option><option>Flash Express</option><option>Kerry Express</option></select></label>}<Button className="full" onClick={() => store.transitionOrder(order.id, action[1] as OrderStatus, "seller", `${action[0]} · ${transport}`, "Tech Shop")}>{action[0]}</Button></div>}</aside></div></div>;
}

const transportStatuses: OrderStatus[] = ["WAITING_PICKUP", "PICKED_UP", "IN_TRANSIT", "AT_SORTING_CENTER", "LEFT_SORTING_CENTER", "AT_DESTINATION_HUB", "OUT_FOR_DELIVERY", "DELIVERY_FAILED", "DELIVERED", "RETURNING", "RETURNED_TO_STORE"];

export function TransportJobsPage() {
  const store = useStore(); const [status, setStatus] = useState(""); const [search, setSearch] = useState("");
  const jobs = store.orders.filter((order) => order.transporter === "Tech Express" && (!status || order.status === status) && (!search || `${order.id} ${order.tracking} ${order.customerName}`.toLowerCase().includes(search.toLowerCase())));
  return <div><PageHeader title="งานขนส่ง" text={`${jobs.length} งานที่มอบหมายให้ Tech Express`} /><div className="table-tools jobs-tools"><div className="field-icon"><Search /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาเลขออเดอร์ พัสดุ หรือลูกค้า" /></div><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">ทุกสถานะ</option>{transportStatuses.map((value) => <option value={value} key={value}>{statusLabel[value]}</option>)}</select></div><div className="delivery-grid">{jobs.map((order) => <div className="delivery-card" key={order.id}><div><b>#{order.id}</b><StatusPill status={order.status} /></div><p><Store /> รับจาก: {getStore(order.storeId).name}</p><p><User /> ผู้รับ: {order.customerName}</p><p><Truck /> {order.tracking}</p><p>{order.address}</p><Link to={`/transporter/jobs/${order.id}`}><Button variant="secondary">ดูรายละเอียด</Button></Link></div>)}</div></div>;
}

export function TransportJobDetailPage() {
  const { id = "" } = useParams(); const store = useStore(); const order = store.orders.find((item) => item.id === id); const [modal, setModal] = useState(false); const [next, setNext] = useState<OrderStatus | "">(""); const [note, setNote] = useState(""); const [location, setLocation] = useState("");
  if (!order) return <Navigate to="/transporter/jobs" />;
  const valid = transitions[order.status] || [];
  return <div><PageHeader title={`งานขนส่ง #${order.id}`} text={`${order.tracking} · ${order.customerName}`} actions={valid.length ? <Button onClick={() => { setNext(valid[0]); setModal(true); }}>อัปเดตสถานะ</Button> : undefined} /><div className="seller-order-detail"><OrderTimeline order={order} /><aside><div className="info-card"><h3>จุดรับสินค้า</h3><p>{getStore(order.storeId).name}</p></div><div className="info-card"><h3>ปลายทาง</h3><p>{order.customerName}</p><p>{order.address}</p></div><div className="info-card"><h3>สินค้า</h3>{order.items.map((item) => <p key={item.productId}>{store.products.find((product) => product.id === item.productId)?.name}</p>)}</div></aside></div>{modal && <Modal title="อัปเดตสถานะงานขนส่ง" onClose={() => setModal(false)}><label>สถานะถัดไป<select value={next} onChange={(event) => setNext(event.target.value as OrderStatus)}>{valid.map((value) => <option value={value} key={value}>{statusLabel[value]}</option>)}</select></label>{next === "DELIVERY_FAILED" && <label>เหตุผล<select value={note} onChange={(event) => setNote(event.target.value)}><option>ไม่พบผู้รับ</option><option>ติดต่อไม่ได้</option></select></label>}<label>ตำแหน่ง<Input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="เช่น ศูนย์คัดแยกบางนา" /></label><label>หมายเหตุ<textarea value={note} onChange={(event) => setNote(event.target.value)} /></label><div className="modal-actions"><Button variant="ghost" onClick={() => setModal(false)}>ยกเลิก</Button><Button onClick={() => { if (!next) return; store.transitionOrder(order.id, next, "transporter", note, location); setModal(false); }}>ยืนยันการอัปเดต</Button></div></Modal>}</div>;
}

export function TransportDashboardPage() {
  const store = useStore(); const jobs = store.orders.filter((order) => order.transporter === "Tech Express");
  const stats = [
    ["งานที่ได้รับ", jobs.length, Package], ["รอรับสินค้า", jobs.filter((order) => order.status === "WAITING_PICKUP").length, Store],
    ["กำลังขนส่ง", jobs.filter((order) => !["WAITING_PICKUP", "DELIVERED", "RETURNED_TO_STORE"].includes(order.status)).length, Truck],
    ["สำเร็จ", jobs.filter((order) => order.status === "DELIVERED").length, Shield],
  ] as const;
  return <div><PageHeader title="ภาพรวมงานขนส่ง" text="คำนวณจากงานที่ได้รับมอบหมายจริง" /><div className="stat-grid">{stats.map(([label,value,Icon]) => { const StatIcon = Icon ?? Box; return <div className="stat-card" key={label}><span><StatIcon /></span><div><p>{label}</p><strong>{value}</strong><small>อัปเดตเรียลไทม์</small></div></div>; })}</div><div className="dashboard-jobs"><TransportJobsPage /></div></div>;
}

function PageHeader({ title, text, actions }: { title: string; text: string; actions?: React.ReactNode }) {
  return <div className="page-header"><div><h1>{title}</h1><p>{text}</p></div><div>{actions}</div></div>;
}
function Empty({ title, text }: { title: string; text: string }) {
  return <div className="empty-state"><Box /><h2>{title}</h2><p>{text}</p></div>;
}
