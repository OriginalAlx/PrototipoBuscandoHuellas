import { createContext, useContext, useEffect, useState } from "react";
import type { FormEvent } from "react";
import petsIllustration from "./assets/buscando-huellas-pets.png";
import { isMobilePreview, parseMobileRoute, routeToMobilePath } from "./mobilePreview";

// --- TYPES ---
type SimulationStage =
  | "idle"
  | "contacted"
  | "text-sent"
  | "photo-sent"
  | "awaiting-confirmation"
  | "confirmed"
  | "location-sent"
  | "awaiting-home"
  | "resolved";

export type Route =
  | "login"
  | "register"
  | "home"
  | "map"
  | "alerts"
  | "messages"
  | "profile"
  | "report-type"
  | { name: "create-report"; reportType: "lost" | "found" }
  | { name: "found-matches"; draft: { name: string; description: string; photos: string[]; phone?: string } }
  | { name: "report-detail"; report: Report; from?: "moderation" }
  | { name: "chat"; author: { initials: string; name: string } }
  | "edit-profile"
  | "notifications"
  | "settings"
  | "moderation";

type MainRoute = Exclude<
  Route,
  | "login"
  | "register"
  | { name: "create-report" }
  | { name: "found-matches" }
  | "report-type"
  | { name: "report-detail" }
  | { name: "chat" }
  | "edit-profile"
  | "notifications"
  | "settings"
  | "moderation"
>;

type IconName =
  | "home" | "map" | "alert" | "message" | "profile" | "paw" | "bell" | "gear"
  | "logout" | "chevron" | "location" | "target" | "person" | "mail" | "lock"
  | "eye" | "close" | "check" | "camera" | "back" | "dog" | "plus" | "phone"
  | "share" | "flag" | "expand" | "send" | "navigate" | "minus" | "paperclip"
  | "search" | "locationPlus" | "checkCircle" | "image" | "homeFilled"
  | "sun" | "moon" | "device" | "globe"
  | "pencil" | "trash" | "refresh";

export type Report = {
  name: string;
  description: string;
  status: string;
  color: string;
  distance: string;
  position: "left" | "center" | "right";
  imageUrl: string;
  author: { initials: string; name: string; };
  phone?: string;
};

type ChatMessage = {
  id: number;
  type: "text" | "image" | "location" | "system";
  content: string;
  sender: "me" | "them" | "system";
  timestamp: string;
};

type Simulation = {
  active: boolean;
  stage: SimulationStage;
  report: Report | null;
  chatPartner: { initials: string; name: string } | null;
};

// --- ICONS ---
function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    home: (<><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>),
    homeFilled: (<path d="M3 12 12 3l9 9v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />),
    map: (<><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z" /><path d="M9 3v15M15 6v15" /></>),
    alert: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></>),
    message: (<><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" /><path d="M8 10h8M8 14h5" /></>),
    profile: (<><circle cx="12" cy="8" r="4" /><path d="M4.5 21a7.5 7.5 0 0 1 15 0" /></>),
    paw: (<><ellipse cx="8" cy="7" rx="2.3" ry="3.2" transform="rotate(-22 8 7)" /><ellipse cx="16" cy="7" rx="2.3" ry="3.2" transform="rotate(22 16 7)" /><ellipse cx="4.5" cy="12.5" rx="2" ry="3" transform="rotate(-32 4.5 12.5)" /><ellipse cx="19.5" cy="12.5" rx="2" ry="3" transform="rotate(32 19.5 12.5)" /><path d="M12 10c-4 0-7 4-7 7.7 0 2.7 2 3.8 4 3.1 1.1-.4 1.9-1.1 3-1.1s1.9.7 3 1.1c2 .7 4-.4 4-3.1C19 14 16 10 12 10Z" /></>),
    bell: (<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>),
    gear: (<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3A1.7 1.7 0 0 0 14 21v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9A1.7 1.7 0 0 0 21 10h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>),
    logout: (<><path d="M10 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5" /><path d="m15 16 4-4-4-4M19 12H9" /></>),
    chevron: <path d="m9 18 6-6-6-6" />,
    location: (<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>),
    target: (<><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>),
    person: (<><circle cx="12" cy="8" r="3" /><path d="M6.5 19a5.5 5.5 0 0 1 11 0" /></>),
    mail: (<><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 6.7 5.1a2.1 2.1 0 0 0 2.6 0L20 7" /></>),
    lock: (<><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>),
    eye: (<><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    check: <path d="m5 12 4 4L19 6" />,
    camera: (<><path d="M14.5 5 13 3h-2L9.5 5H6a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3Z" /><circle cx="12" cy="13" r="4" /></>),
    back: <path d="m15 18-6-6 6-6" />,
    dog: (<><path d="M6 10 4 5l5 2h6l5-2-2 5v5a6 6 0 0 1-12 0Z" /><path d="M9 13h.01M15 13h.01M10 17c1.3-1 2.7-1 4 0" /></>),
    plus: <path d="M12 5v14M5 12h14" />,
    phone: <path d="M6.5 3h3l1.5 4-2 1.5a15 15 0 0 0 6.5 6.5l1.5-2 4 1.5v3A2.5 2.5 0 0 1 18.5 21C10 20.5 3.5 14 3 5.5A2.5 2.5 0 0 1 5.5 3Z" />,
    share: (<><circle cx="17" cy="5" r="2.5" /><circle cx="7" cy="12" r="2.5" /><circle cx="17" cy="19" r="2.5" /><path d="m9.2 10.8 5.6-3.6M9.2 13.2l5.6 3.6" /></>),
    flag: (<><path d="M5 21V4" /><path d="M5 4c3.5-1.6 6.5 1.6 10 0v8c-3.5 1.6-6.5-1.6-10 0" /></>),
    expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
    send: (<><path d="M21 3 3 10.5l7 2.5 2.5 7Z" /><path d="M10 13 21 3" /></>),
    navigate: <path d="M3.5 3.5 20.5 11 12 13l-2 7.5Z" />,
    minus: <path d="M5 12h14" />,
    paperclip: <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 17.93 8.8l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />,
    search: (<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>),
    locationPlus: (<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><path d="M12 7v6M9 10h6" /></>),
    checkCircle: (<><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>),
    image: (<><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="2" /><path d="m21 16-4.5-4.5L7 21" /></>),
    sun: (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
    moon: <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8Z" />,
    device: (<><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M11 18.5h2" /></>),
    globe: (<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" /></>),
    pencil: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />,
    trash: <path d="M3 6h18M8 6V4h8v2M7 6l1 13h8l1-13M10 11v5M14 11v5" />,
    refresh: <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />,
  };
  const filled = name === "paw";
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {paths[name]}
    </svg>
  );
}

// --- SHARED ---
const navItems: { label: string; route: MainRoute; icon: IconName }[] = [
  { label: "Inicio", route: "home", icon: "home" },
  { label: "Mapa", route: "map", icon: "map" },
  { label: "Alertas", route: "alerts", icon: "alert" },
  { label: "Mensajes", route: "messages", icon: "message" },
  { label: "Perfil", route: "profile", icon: "profile" },
];

const MobilePreviewContext = createContext(false);

function Frame({ children }: { children: React.ReactNode }) {
  const mobilePreview = useContext(MobilePreviewContext);
  if (mobilePreview) {
    return (
      <section className="relative flex h-full w-full flex-col overflow-hidden bg-[#1A1612]">
        {children}
      </section>
    );
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#100D0A]">
      <section className="relative flex min-h-[800px] w-full max-w-[360px] flex-col overflow-hidden bg-[#1A1612] shadow-2xl shadow-black/30 sm:my-6 sm:h-[852px] sm:min-h-0 sm:rounded-[28px]">
        {children}
      </section>
    </main>
  );
}

function BottomNav({ active, navigate, unreadMessages }: { active: MainRoute; navigate: (route: Route) => void; unreadMessages?: number }) {
  if (useContext(MobilePreviewContext)) return null;
  return (
    <nav aria-label="Navegación principal" className="absolute inset-x-0 bottom-0 z-20 flex h-[76px] items-stretch border-t border-[#40362D] bg-[#2B241D]/95 px-2 backdrop-blur-md">
      {navItems.map((item) => (
        <button key={item.route} type="button" onClick={() => navigate(item.route)} aria-current={active === item.route ? "page" : undefined} className={`relative flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#B85C38] ${active === item.route ? "text-[#B85C38]" : "text-[#A89F91] hover:text-[#FAF6EF]"}`}>
          {active === item.route && <span className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-[#B85C38]" />}
          {item.route === "messages" && unreadMessages && unreadMessages > 0 && active !== "messages" && (
            <span className="absolute right-3 top-1.5 grid size-4 place-items-center rounded-full bg-[#DC2626] text-[9px] font-bold text-white">{unreadMessages}</span>
          )}
          <Icon name={item.icon} className="size-[21px]" />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div role="status" className="absolute inset-x-6 bottom-[88px] z-50 flex items-center gap-2 rounded-xl border border-[#4B4035] bg-[#2B241D] px-4 py-3 text-sm text-[#FAF6EF] shadow-xl">
      <span className="grid size-6 place-items-center rounded-full bg-[#16A34A] text-white"><Icon name="check" className="size-4" /></span>
      {message}
    </div>
  );
}

function Modal({ title, children, close }: { title: string; children: React.ReactNode; close: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-black/60 p-3" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="w-full rounded-2xl border border-[#40362D] bg-[#2B241D] p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="modal-title" className="font-heading text-xl font-semibold text-[#FAF6EF]">{title}</h2>
          <button type="button" onClick={close} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full text-[#A89F91] hover:bg-white/5 hover:text-white"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputClass = "h-14 w-full rounded-xl border border-[#4B4035] bg-[#2B241D] px-4 text-[15px] text-[#FAF6EF] outline-none placeholder:text-[#A89F91] focus:border-[#B85C38]";

// --- AUTH ---
function AuthScreen({ register, navigate, notify }: { register: boolean; navigate: (r: Route) => void; notify: (m: string) => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!register && email.trim().toLowerCase() === "moderador@demo.com") {
      notify("Sesión iniciada");
      navigate("moderation");
      return;
    }
    notify(register ? "Cuenta creada correctamente" : "Sesión iniciada");
    navigate("home");
  };
  return (
    <Frame>
      <div className="flex flex-1 flex-col px-6 pb-9 pt-8">
        <header className="flex flex-col items-center text-center">
          {register ? (
            <div className="mb-5 grid size-[72px] place-items-center rounded-[24px] border border-[#B85C38]/25 bg-[#2B241D] text-[#B85C38]"><Icon name="paw" className="size-12" /></div>
          ) : (
            <img src={petsIllustration} alt="Un perro y un gato sentados juntos" className="h-[210px] w-[280px] object-cover" />
          )}
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[.28em] text-[#B85C38]">Buscando Huellas</p>
          <h1 className="font-heading text-[30px] font-semibold text-[#FAF6EF]">{register ? "Crear cuenta" : "Buscando Huellas"}</h1>
          <p className="mt-2 text-sm text-[#A89F91]">{register ? "Completa tus datos para registrarte" : "Inicia sesión para continuar"}</p>
        </header>
        <form onSubmit={submit} className="mt-7 flex flex-col gap-3.5">
          {register && <input className={inputClass} name="name" placeholder="Nombre completo" autoComplete="name" required />}
          <input className={inputClass} type="email" name="email" placeholder="Correo electrónico" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="relative">
            <input className={`${inputClass} pr-12`} type={showPassword ? "text" : "password"} name="password" placeholder="Contraseña" minLength={6} required />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} className="absolute right-2 top-2 grid size-10 place-items-center rounded-lg text-[#A89F91] hover:text-white"><Icon name="eye" /></button>
          </div>
          {register && <input className={inputClass} type={showPassword ? "text" : "password"} name="confirmation" placeholder="Confirmar contraseña" minLength={6} required />}
          <button type="submit" className="mt-1 h-[52px] rounded-xl bg-[#B85C38] font-semibold text-white hover:bg-[#C96944]">{register ? "Registrarme" : "Iniciar sesión"}</button>
        </form>
        <button type="button" onClick={() => navigate(register ? "login" : "register")} className="mt-6 text-sm font-bold text-[#B85C38] underline-offset-4 hover:underline">{register ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate aquí"}</button>
      </div>
    </Frame>
  );
}

// --- DATA ---
const baseReports: Report[] = [
  { name: "Luna", description: "Pequeña, color crema y muy cariñosa. Lleva collar verde.", status: "Perdida", color: "#DC2626", distance: "A 2.0 km de ti", position: "left", imageUrl: "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=400&fit=crop", author: { initials: "MG", name: "María González" } },
  { name: "Milo", description: "Gato gris atigrado visto cerca del parque central.", status: "Avistado", color: "#F59E0B", distance: "A 3.4 km de ti", position: "center", imageUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTyfFx4JSZpbXNyYLIfjvYKjVzK_RPQqvnG1FN-w_iCUA&s=10", author: { initials: "JR", name: "Juan Ramírez" } },
  { name: "Bruno", description: "Golden Retriever amigable, encontrado esta mañana cerca de la plaza.", status: "Encontrado", color: "#16A34A", distance: "A 5.1 km de ti", position: "right", imageUrl: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=400&h=400&fit=crop", author: { initials: "CF", name: "Carlos Fernández" } },
  { name: "Coco", description: "Caniche blanco, muy asustadizo. Tenía un moño rojo.", status: "Encontrado", color: "#16A34A", distance: "A 1.2 km de ti", position: "center", imageUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsSqq0TtYvAAwe_WAYK_HRHWmW5yDOYarsH4eSq65JgYmwNCYZp2Y3k8aG&s=10", author: { initials: "LB", name: "Lucía Benítez" } },
  { name: "Rocky", description: "Bulldog francés color fuego, muy juguetón. Se escapó del patio.", status: "Perdida", color: "#DC2626", distance: "A 4.5 km de ti", position: "left", imageUrl: "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400&h=400&fit=crop", author: { initials: "RA", name: "Roberto Acosta" } },
];

// --- HOME ---
function Home({ navigate, myReport }: { navigate: (r: Route) => void; myReport: Report | null }) {
  const allReports = myReport ? [myReport, ...baseReports] : baseReports;
  return (
    <Frame>
      <header className="flex h-[68px] items-center justify-between border-b border-[#2F2821] px-6">
        <h1 className="font-heading text-xl font-semibold text-[#FAF6EF]">Buscando Huellas</h1>
        <div className="flex gap-3">
          <button type="button" onClick={() => navigate("alerts")} aria-label="Notificaciones" className="relative grid size-9 place-items-center rounded-full text-[#A89F91] hover:bg-[#2B241D]"><Icon name="bell" /></button>
          <button type="button" onClick={() => navigate("profile")} aria-label="Abrir perfil" className="grid size-9 place-items-center rounded-full bg-[#B85C38] text-xs font-bold text-white">AP</button>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto px-6 pb-[90px] pt-5">
        <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#A89F91]">Comunidad</p>
        <h2 className="mt-1 font-heading text-[28px] font-semibold text-[#FAF6EF]">Hola, Alex</h2>
        <div className="mb-3 mt-5 flex items-center justify-between">
          <h2 className="font-heading text-[22px] font-semibold text-[#FAF6EF]">Reportes recientes</h2>
          <button type="button" onClick={() => navigate("map")} className="text-sm font-semibold text-[#B85C38] hover:underline">Ver todos</button>
        </div>
        <div className="flex flex-col gap-3">
          {allReports.map((report, idx) => (
            <button key={report.name + idx} type="button" onClick={() => navigate({ name: "report-detail", report })} className={`group flex min-h-[126px] gap-3 rounded-xl border p-3 text-left transition-colors ${myReport && idx === 0 ? "border-[#B85C38] bg-[#B85C38]/10 hover:bg-[#B85C38]/15" : "border-[#40362D] bg-[#2B241D] hover:border-[#5A493A]"}`}>
              <div className="relative">
                <img src={report.imageUrl} alt={`Foto de ${report.name}`} className="size-20 shrink-0 rounded-lg object-cover" />
                {myReport && idx === 0 && (
                  <span className="absolute -right-1 -top-1 rounded-full bg-[#B85C38] px-1.5 py-0.5 text-[9px] font-bold text-white">MÍO</span>
                )}
              </div>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex justify-between gap-2">
                  <strong className="font-heading text-lg text-[#FAF6EF]">{report.name}</strong>
                  <span className="h-fit rounded-md px-2 py-1 text-[10px] font-bold text-white" style={{ backgroundColor: report.color }}>{report.status}</span>
                </span>
                <span className="mt-1 line-clamp-2 text-xs text-[#A89F91]">{report.description}</span>
                <span className="mt-auto flex items-center text-[11px] text-[#A89F91]"><Icon name="location" className="mr-1 size-3.5 text-[#B85C38]" />{report.distance}<Icon name="chevron" className="ml-auto size-4" /></span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <BottomNav active="home" navigate={navigate} />
    </Frame>
  );
}

// --- MAP ---
const mapTiles = [[5587, 9404], [5588, 9404], [5587, 9405], [5588, 9405]];
const markers = [
  { label: "Luna · Perdida", color: "#DC2626", left: "42%", top: "38%", report: baseReports[0] },
  { label: "Milo · Avistado", color: "#F59E0B", left: "62%", top: "45%", report: baseReports[1] },
  { label: "Bruno · Encontrado", color: "#16A34A", left: "50%", top: "55%", report: baseReports[2] },
  { label: "Coco · Encontrado", color: "#16A34A", left: "35%", top: "60%", report: baseReports[3] },
  { label: "Rocky · Perdida", color: "#DC2626", left: "58%", top: "32%", report: baseReports[4] },
  { label: "Mascota avistada", color: "#F59E0B", left: "45%", top: "68%" },
];

function MapScreen({ navigate, notify, myReport }: { navigate: (r: Route) => void; notify: (m: string) => void; myReport: Report | null }) {
  const [selectedMarker, setSelectedMarker] = useState<(typeof markers)[number] | null>(null);
  const allMarkers = myReport
    ? [...markers, { label: `${myReport.name} · Mío`, color: myReport.color, left: "50%", top: "50%", report: myReport }]
    : markers;
  return (
    <Frame>
      <div className="absolute inset-x-0 top-0 bottom-[76px] overflow-hidden bg-[#E9E4DA]" aria-label="Mapa de reportes">
        <div className="absolute -left-[76px] -top-[110px] grid w-[512px] grid-cols-2">
          {mapTiles.map(([x, y]) => (<img key={`${x}-${y}`} src={`https://tile.openstreetmap.org/14/${x}/${y}.png`} alt="" className="block size-64 max-w-none" />))}
        </div>
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#B85C38]/40 bg-[#B85C38]/10" style={{ width: "200px", height: "200px" }} aria-hidden="true" />
        {allMarkers.map((m, i) => (<button key={i} type="button" onClick={() => m.report && setSelectedMarker(m)} aria-label={m.label} className={`absolute grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white text-white shadow-lg transition-transform hover:scale-110 ${m.report === myReport ? "ring-2 ring-[#B85C38] ring-offset-2" : ""}`} style={{ backgroundColor: m.color, left: m.left, top: m.top }}><Icon name="paw" className="size-[22px]" /></button>))}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#2563EB]/40" />
            <button type="button" aria-label="Tu ubicación" className="relative grid size-11 place-items-center rounded-full border-[3px] border-white bg-[#2563EB] text-white"><Icon name="person" className="size-6" /></button>
          </div>
        </div>
        <div className="absolute left-3 top-3 rounded-lg bg-[#1A1612]/90 px-3 py-2">
          <p className="font-heading text-sm font-semibold text-[#FAF6EF]">{allMarkers.length} reportes activos</p>
          <p className="text-[10px] text-[#A89F91]">Carapeguá · Radio: 5 km</p>
        </div>
        <button type="button" onClick={() => navigate("report-type")} className="absolute bottom-6 left-1/2 flex h-12 -translate-x-1/2 items-center gap-2 rounded-xl bg-[#B85C38] px-5 font-semibold text-white shadow-lg"><Icon name="paw" />Reportar</button>
        <button type="button" onClick={() => notify("Mapa centrado en Carapeguá")} aria-label="Centrar en mi ubicación" className="absolute bottom-6 right-5 grid size-12 place-items-center rounded-full bg-[#2B241D] text-[#FAF6EF] shadow-lg"><Icon name="target" /></button>
      </div>
      <BottomNav active="map" navigate={navigate} />
      {selectedMarker && selectedMarker.report && (
        <div className="absolute inset-x-0 bottom-[76px] z-30 flex justify-center bg-black/60 p-4" onClick={() => setSelectedMarker(null)}>
          <div className="w-full max-w-[340px] rounded-2xl border border-[#40362D] bg-[#2B241D] p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex gap-3">
              <img src={selectedMarker.report.imageUrl} alt={`Foto de ${selectedMarker.report.name}`} className="size-20 shrink-0 rounded-xl object-cover" />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-heading text-lg font-semibold text-[#FAF6EF]">{selectedMarker.report.name}</h3>
                  <span className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: selectedMarker.report.color }}>{selectedMarker.report.status}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[#A89F91]">{selectedMarker.report.description}</p>
                <span className="mt-2 flex items-center text-[11px] text-[#A89F91]"><Icon name="location" className="mr-1 size-3 text-[#B85C38]" />{selectedMarker.report.distance}</span>
              </div>
            </div>
            <button type="button" onClick={() => { setSelectedMarker(null); navigate({ name: "report-detail", report: selectedMarker.report }); }} className="mt-3 h-10 w-full rounded-xl bg-[#B85C38] text-sm font-semibold text-white transition-colors hover:bg-[#C96944]">Ver detalle completo</button>
          </div>
        </div>
      )}
    </Frame>
  );
}

// --- REPORT TYPE ---
function ReportTypeSelection({ navigate }: { navigate: (r: Route) => void }) {
  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-center border-b border-[#2F2821] px-6">
        <button type="button" onClick={() => navigate("map")} aria-label="Cerrar" className="absolute left-4 grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="close" className="size-6" /></button>
        <h1 className="font-heading text-xl font-semibold text-[#FAF6EF]">Nuevo reporte</h1>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10">
        <div className="mb-6 grid size-20 place-items-center rounded-full bg-[#2B241D] text-[#B85C38]"><Icon name="paw" className="size-12" /></div>
        <h2 className="font-heading text-2xl font-semibold text-[#FAF6EF]">¿Qué deseas reportar?</h2>
        <p className="mt-2 text-sm text-[#A89F91]">Selecciona una opción</p>
        <div className="mt-10 flex w-full flex-col gap-4">
          <button type="button" onClick={() => navigate({ name: "create-report", reportType: "lost" })} className="flex items-center gap-4 rounded-2xl border-2 border-[#DC2626]/60 bg-[#DC2626]/15 p-5 text-left transition-all hover:bg-[#DC2626]/25 active:scale-[0.98]">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#DC2626]/20 text-[#DC2626]"><Icon name="locationPlus" className="size-6" /></span>
            <span className="flex flex-col"><span className="font-heading text-xl font-semibold text-[#DC2626]">Perdí mi mascota</span><span className="mt-0.5 text-sm text-[#A89F91]">La comunidad te ayuda a buscarla</span></span>
          </button>
          <button type="button" onClick={() => navigate({ name: "create-report", reportType: "found" })} className="flex items-center gap-4 rounded-2xl border-2 border-[#16A34A]/60 bg-[#16A34A]/15 p-5 text-left transition-all hover:bg-[#16A34A]/25 active:scale-[0.98]">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#16A34A]/20 text-[#16A34A]"><Icon name="checkCircle" className="size-6" /></span>
            <span className="flex flex-col"><span className="font-heading text-xl font-semibold text-[#16A34A]">Encontré una mascota</span><span className="mt-0.5 text-sm text-[#A89F91]">Ayuda a reunirla con su dueño</span></span>
          </button>
        </div>
      </div>
    </Frame>
  );
}

// --- CREATE REPORT ---
const samplePhotos = ["https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=200&h=200&fit=crop", "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=200&h=200&fit=crop", "https://images.unsplash.com/photo-1552053831-71594a27632d?w=200&h=200&fit=crop"];

function CreateReport({ reportType, navigate, notify, onPublish }: { reportType: "lost" | "found"; navigate: (r: Route) => void; notify: (m: string) => void; onPublish: (report: Report) => void }) {
  const [petName, setPetName] = useState("");
  const [phone, setPhone] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [location, setLocation] = useState("Carapeguá, Paraguay");
  const [description, setDescription] = useState("");
  const [retained, setRetained] = useState<boolean | null>(null);
  const [showRetainModal, setShowRetainModal] = useState(false);

  const handleAddPhotos = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    const newPhotos = Array.from(files).map((file) => URL.createObjectURL(file));
    setPhotos((prev) => [...prev, ...newPhotos].slice(0, 5));
    event.target.value = "";
  };
  const handleTakePhoto = () => {
    if (photos.length >= 5) { notify("Máximo 5 fotos"); return; }
    const url = samplePhotos[photos.length % samplePhotos.length];
    setPhotos((prev) => [...prev, url]);
    notify("Foto tomada");
  };
  const removePhoto = (index: number) => setPhotos((prev) => prev.filter((_, i) => i !== index));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (reportType === "found") {
      navigate({ name: "found-matches", draft: { name: petName || "Mascota sin nombre", description, photos, phone: phone.trim() || undefined } });
      return;
    }
    const newReport: Report = {
      name: petName || "Mascota sin nombre", description, status: "Perdida", color: "#DC2626", distance: "Recién publicado", position: "center",
      imageUrl: photos[0] ?? "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=400&fit=crop", author: { initials: "AP", name: "Alex Peralta" }, phone: phone.trim() || undefined,
    };
    onPublish(newReport);
  };

  const title = reportType === "lost" ? "Reportar mascota perdida" : "Reportar mascota encontrada";

  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-center border-b border-[#2F2821] px-6">
        <button type="button" onClick={() => navigate("report-type")} aria-label="Volver" className="absolute left-4 grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="close" className="size-6" /></button>
        <h1 className="font-heading text-xl font-semibold text-[#FAF6EF]">{title}</h1>
      </header>
      <form id="create-report-form" onSubmit={submit} className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pb-[96px] pt-5">
        <section className="flex flex-col gap-2">
          <label className="text-sm text-[#A89F91]">Nombre de la mascota</label>
          <input value={petName} onChange={(e) => setPetName(e.target.value)} className={inputClass} placeholder="Ej: Firulais" autoComplete="off" />
        </section>
        <section className="flex flex-col gap-2">
          <label className="text-sm text-[#A89F91]">Descripción</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required placeholder="Descripción (raza, color, último lugar visto...)" className="h-[120px] resize-none rounded-xl border border-[#4B4035] bg-[#2B241D] p-4 text-[15px] text-[#FAF6EF] outline-none placeholder:text-[#756D62] focus:border-[#B85C38]" />
        </section>
        <section className="rounded-2xl border border-[#40362D] bg-[#2B241D] p-5">
          <h2 className="mb-4 font-heading text-lg font-semibold text-[#FAF6EF]">Ubicación</h2>
          <button type="button" onClick={() => { setLocation("Tu ubicación · Carapeguá"); notify("Ubicación actual detectada"); }} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#B85C38] font-semibold text-[#1A1612] transition-colors hover:bg-[#C96944]"><Icon name="target" />Obtener mi ubicación actual</button>
          <button type="button" onClick={() => setLocation((current) => current === "Centro, Carapeguá" ? "Carapeguá, Paraguay" : "Centro, Carapeguá")} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#4B4035] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]"><Icon name="location" />Seleccionar en mapa</button>
          {location !== "Carapeguá, Paraguay" && <p className="mt-3 text-sm font-medium text-[#B85C38]">{location}</p>}
        </section>
        <section className="flex flex-col gap-2">
          <label className="text-sm text-[#A89F91]">Teléfono de contacto <span className="text-[#756D62]">(opcional)</span></label>
          <div className="flex items-center gap-3 rounded-xl border border-[#4B4035] bg-[#2B241D] px-4 focus-within:border-[#B85C38]">
            <Icon name="phone" className="size-5 shrink-0 text-[#A89F91]" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="h-14 flex-1 bg-transparent text-[15px] text-[#FAF6EF] outline-none placeholder:text-[#756D62]" type="tel" placeholder="+595 981 000 000" inputMode="tel" />
          </div>
          <p className="text-xs text-[#756D62]">Se mostrará en el reporte para que te contacten</p>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-lg font-semibold text-[#FAF6EF]">Fotos de la mascota <span className="text-sm font-normal text-[#A89F91]">(opcional)</span></h2>
            <span className="text-sm text-[#A89F91]">{photos.length}/5 fotos</span>
          </div>
          <div className="rounded-2xl border border-[#40362D] bg-[#2B241D] p-5">
            {photos.length === 0 ? (
              <div className="flex flex-col items-center gap-4 py-2">
                <div className="grid size-16 place-items-center rounded-2xl bg-[#1A1612] text-[#B85C38]"><Icon name="image" className="size-8" /></div>
                <label className="flex h-12 w-full max-w-[240px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#B85C38] font-semibold text-[#1A1612] transition-colors hover:bg-[#C96944]"><input type="file" accept="image/*" multiple className="sr-only" onChange={handleAddPhotos} /><Icon name="plus" />Agregar fotos</label>
                <button type="button" onClick={handleTakePhoto} className="flex h-12 w-full max-w-[240px] items-center justify-center gap-2 rounded-xl border border-[#4B4035] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]"><Icon name="camera" />Tomar foto</button>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((photo, index) => (<div key={index} className="relative aspect-square overflow-hidden rounded-xl bg-[#1A1612]"><img src={photo} alt={`Foto ${index + 1}`} className="h-full w-full object-cover" /><button type="button" onClick={() => removePhoto(index)} aria-label={`Quitar foto ${index + 1}`} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/60 text-white transition-colors hover:bg-[#DC2626]"><Icon name="close" className="size-3.5" /></button></div>))}
                  {photos.length < 5 && (<label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#6E655A] bg-[#1A1612] text-[#A89F91] transition-colors hover:border-[#B85C38] hover:text-[#B85C38]"><input type="file" accept="image/*" multiple className="sr-only" onChange={handleAddPhotos} /><Icon name="plus" className="size-6" /><span className="text-[10px]">Más</span></label>)}
                </div>
                <button type="button" onClick={handleTakePhoto} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#4B4035] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]"><Icon name="camera" />Tomar foto</button>
              </div>
            )}
          </div>
        </section>
      </form>
      <div className="absolute inset-x-0 bottom-0 z-20 border-t border-[#40362D] bg-[#1A1612]/95 px-6 py-3 backdrop-blur-md">
        <button type="submit" form="create-report-form" disabled={!description.trim()} className={`h-[52px] w-full rounded-xl text-base font-semibold transition-colors ${description.trim() ? "bg-[#B85C38] text-white shadow-lg shadow-[#B85C38]/15 hover:bg-[#C96944]" : "cursor-not-allowed bg-[#40362D] text-[#A89F91]"}`}>
          {reportType === "found" && retained === null ? "Continuar" : "Publicar Reporte"}
        </button>
      </div>
      {showRetainModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-6" onClick={() => setShowRetainModal(false)}>
          <div className="w-full rounded-2xl border border-[#40362D] bg-[#2B241D] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-[#B85C38]/15 text-[#B85C38]"><Icon name="paw" className="size-8" /></div>
            <h3 className="font-heading text-xl font-semibold text-center text-[#FAF6EF]">¿Pudiste retener a la mascota?</h3>
            <p className="mt-2 text-center text-sm text-[#A89F91]">Tu respuesta determinará el estado del reporte</p>
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" onClick={() => { setRetained(true); setShowRetainModal(false); setTimeout(() => (document.getElementById("create-report-form") as HTMLFormElement)?.requestSubmit(), 100); }} className="flex items-center gap-3 rounded-xl border border-[#16A34A]/60 bg-[#16A34A]/15 p-4 text-left transition-all hover:bg-[#16A34A]/25">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#16A34A]/20 text-[#16A34A]"><Icon name="check" className="size-5" /></span>
                <span className="flex flex-col"><span className="font-heading text-base font-semibold text-[#16A34A]">Sí, la retuve</span><span className="text-xs text-[#A89F91]">El reporte será "Encontrado"</span></span>
              </button>
              <button type="button" onClick={() => { setRetained(false); setShowRetainModal(false); setTimeout(() => (document.getElementById("create-report-form") as HTMLFormElement)?.requestSubmit(), 100); }} className="flex items-center gap-3 rounded-xl border border-[#F59E0B]/60 bg-[#F59E0B]/15 p-4 text-left transition-all hover:bg-[#F59E0B]/25">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F59E0B]/20 text-[#F59E0B]"><Icon name="eye" className="size-5" /></span>
                <span className="flex flex-col"><span className="font-heading text-base font-semibold text-[#F59E0B]">No, solo la vi</span><span className="text-xs text-[#A89F91]">El reporte será "Avistado"</span></span>
              </button>
            </div>
            <button type="button" onClick={() => setShowRetainModal(false)} className="mt-4 w-full text-center text-sm text-[#A89F91] hover:text-[#FAF6EF]">Cancelar</button>
          </div>
        </div>
      )}
    </Frame>
  );
}

// --- REPORT DETAIL ---
function ReportDetail({ report, navigate, notify, onReport, backTo = "home" }: { report: Report; navigate: (r: Route) => void; notify: (m: string) => void; onReport: (report: Report, reason: string) => void; backTo?: Route }) {
  const [comment, setComment] = useState("");
  const [reportReason, setReportReason] = useState<string | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const reportOptions = ["Es spam o está duplicado", "Es falso o parece una estafa", "La información es incorrecta", "Contenido inapropiado u ofensivo", "Contiene información privada", "Otro motivo"];
  const submitComment = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!comment.trim()) return; setComment(""); notify("Comentario publicado"); };
  const d = { ...report, timeAgo: "Hace 2 días", city: "Carapeguá, Paraguay" };

  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-between border-b border-[#2F2821] px-4">
        <button type="button" onClick={() => navigate(backTo)} aria-label="Volver" className="grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="back" className="size-6" /></button>
        <h1 className="font-heading text-lg font-semibold text-[#FAF6EF]">Detalle del reporte</h1>
        <div className="flex gap-1">
          <button type="button" onClick={() => notify("Compartiendo reporte...")} aria-label="Compartir" className="grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="share" /></button>
          <button type="button" onClick={() => setShowReportModal(true)} aria-label="Reportar" className="grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="flag" /></button>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto pb-[88px]">
        <div className="relative">
          <img src={d.imageUrl} alt={`Foto de ${d.name}`} className="h-[360px] w-full object-cover" />
          <button type="button" onClick={() => notify("Vista ampliada")} aria-label="Ampliar foto" className="absolute bottom-4 right-4 grid size-11 place-items-center rounded-xl bg-[#2B241D]/90 text-[#FAF6EF] backdrop-blur-sm transition-colors hover:bg-[#2B241D]"><Icon name="expand" /></button>
        </div>
        <div className="flex flex-col gap-5 px-6 pt-5">
          <div>
            <h2 className="font-heading text-[30px] font-semibold leading-tight text-[#FAF6EF]">{d.name}</h2>
            <span className="mt-2 block h-[3px] w-10 rounded-full bg-[#B85C38]" />
            <div className="mt-3 flex items-center gap-3">
              <span className="inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold" style={{ backgroundColor: `${d.color}26`, color: d.color }}>{d.status}</span>
              <span className="text-sm text-[#A89F91]">{d.timeAgo}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[#40362D] bg-[#2B241D] p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full border border-[#40362D] bg-[#1A1612] text-sm font-semibold text-[#B85C38]">{d.author.initials}</span>
            <span className="flex flex-1 flex-col"><span className="font-medium text-[#FAF6EF]">{d.author.name}</span><button type="button" onClick={() => navigate("profile")} className="text-left text-sm font-semibold text-[#B85C38] hover:underline">Ver perfil</button></span>
            {d.phone && <a href={`tel:${d.phone}`} aria-label="Llamar" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#B85C38]/15 text-[#B85C38] transition-colors hover:bg-[#B85C38]/25"><Icon name="phone" className="size-5" /></a>}
          </div>
          {d.phone && (
            <a href={`tel:${d.phone}`} className="flex items-center gap-3 rounded-xl border border-[#40362D] bg-[#2B241D] p-4 transition-colors hover:bg-[#372E25]">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#16A34A]/15 text-[#16A34A]"><Icon name="phone" className="size-5" /></span>
              <span className="flex flex-col">
                <span className="text-xs text-[#A89F91]">Teléfono de contacto</span>
                <span className="font-medium text-[#FAF6EF]">{d.phone}</span>
              </span>
            </a>
          )}
          <p className="text-[15px] leading-7 text-[#FAF6EF]">{d.description}</p>
          <div className="rounded-xl border border-[#40362D] bg-[#2B241D] p-4">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#B85C38]/15 text-[#B85C38]"><Icon name="location" className="size-5" /></span>
              <p className="text-sm font-medium text-[#FAF6EF]">{d.distance} · {d.city}</p>
            </div>
            <div className="relative mt-3 h-[180px] overflow-hidden rounded-lg border border-[#40362D] bg-[#E9E4DA]">
              <img src="https://tile.openstreetmap.org/14/5587/9404.png" alt="" className="h-full w-full object-cover" />
              <span className="absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white bg-[#B85C38] text-white shadow-lg"><Icon name="location" className="size-5" /></span>
              <div className="absolute bottom-3 left-3 flex overflow-hidden rounded-lg border border-[#40362D] bg-white text-[#1A1612] shadow">
                <button type="button" aria-label="Alejar" className="grid size-9 place-items-center border-r border-[#40362D]"><Icon name="minus" className="size-4" /></button>
                <button type="button" aria-label="Acercar" className="grid size-9 place-items-center"><Icon name="plus" className="size-4" /></button>
              </div>
            </div>
          </div>
          <button type="button" onClick={() => notify("Abriendo rutas...")} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-[#40362D] bg-[#2B241D] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]"><Icon name="navigate" className="size-5" />Cómo llegar</button>
          <button type="button" onClick={() => navigate({ name: "chat", author: d.author })} className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-[#B85C38] font-semibold text-[#1A1612] shadow-lg shadow-[#B85C38]/15 transition-colors hover:bg-[#C96944]"><Icon name="message" />Contactar</button>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => notify("Compartiendo reporte...")} className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#40362D] bg-[#2B241D] py-3.5 text-sm font-medium text-[#FAF6EF] transition-colors hover:bg-[#372E25]"><Icon name="share" />Compartir</button>
            <button type="button" onClick={() => setShowReportModal(true)} className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#40362D] bg-[#2B241D] py-3.5 text-sm font-medium text-[#FAF6EF] transition-colors hover:bg-[#372E25]"><Icon name="flag" />Reportar</button>
          </div>
          <div className="rounded-xl border border-[#40362D] bg-[#2B241D] p-4">
            <h3 className="font-heading text-lg font-semibold text-[#FAF6EF]">Comentarios</h3>
            <p className="mt-2 text-sm text-[#A89F91]">Aún no hay comentarios. Comparte lo que sepas sobre este reporte.</p>
            <button type="button" onClick={() => notify("Cargando comentarios...")} className="mt-3 w-full text-center text-sm font-semibold text-[#B85C38] hover:underline">Ver comentarios</button>
          </div>
        </div>
      </div>
      <form onSubmit={submitComment} className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 border-t border-[#40362D] bg-[#1A1612]/95 px-4 py-3 backdrop-blur-md">
        <input value={comment} onChange={(e) => setComment(e.target.value)} className="h-12 flex-1 rounded-xl border border-[#4B4035] bg-[#2B241D] px-4 text-[15px] text-[#FAF6EF] outline-none placeholder:text-[#A89F91] focus:border-[#B85C38]" placeholder="Comparte si la viste..." aria-label="Escribir comentario" />
        <button type="submit" aria-label="Enviar comentario" className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#4B4035] bg-[#2B241D] text-[#FAF6EF] transition-colors hover:border-[#B85C38] hover:text-[#B85C38]"><Icon name="send" /></button>
      </form>
      {showReportModal && (
        <div className="absolute inset-0 z-40 flex items-end bg-black/60" onClick={() => setShowReportModal(false)}>
          <div className="w-full rounded-t-3xl bg-[#2B241D] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#40362D]" />
            <h3 className="font-heading text-2xl font-semibold text-[#FAF6EF]">Reportar publicación</h3>
            <p className="mt-2 text-sm text-[#A89F91]">Cuéntanos por qué quieres reportar esta publicación.</p>
            <div className="mt-5 flex flex-col gap-3">
              {reportOptions.map((option) => (<label key={option} className="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition-colors hover:bg-[#1A1612]"><input type="radio" name="report-reason" value={option} checked={reportReason === option} onChange={() => setReportReason(option)} className="size-5 accent-[#B85C38]" /><span className="text-[15px] text-[#FAF6EF]">{option}</span></label>))}
            </div>
            <button type="button" disabled={!reportReason} onClick={() => { if (reportReason) { onReport(report, reportReason); } setShowReportModal(false); setReportReason(null); notify("Reporte enviado a moderación"); }} className={`mt-5 h-12 w-full rounded-xl font-semibold transition-colors ${reportReason ? "bg-[#B85C38] text-[#1A1612] hover:bg-[#C96944]" : "cursor-not-allowed bg-[#40362D] text-[#A89F91]"}`}>Enviar reporte</button>
          </div>
        </div>
      )}
    </Frame>
  );
}

// --- CHAT (simulación controlada por stage, compatible con StrictMode) ---
function ChatScreen({ author, navigate, notify, simulation, setSimulation, onSimulationAction }: {
  author: { initials: string; name: string };
  navigate: (r: Route) => void;
  notify: (m: string) => void;
  simulation: Simulation;
  setSimulation: React.Dispatch<React.SetStateAction<Simulation>>;
  onSimulationAction: (action: "confirm" | "reject" | "home") => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");

  const isSimulation = simulation.active && simulation.chatPartner?.name === author.name;

  useEffect(() => {
    if (!isSimulation) return;
    const stage = simulation.stage;
    const nowTime = () => {
      const now = new Date();
      return `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
    };

    if (stage === "contacted") {
      const t1 = setTimeout(() => {
        setMessages([{
          id: 1, type: "system", content: `${author.name} se puso en contacto contigo sobre tu mascota`, sender: "system", timestamp: nowTime(),
        }]);
      }, 800);
      const t2 = setTimeout(() => {
        setMessages((prev) => [...prev, {
          id: 2, type: "text", content: `¡Hola! Creo que encontré a ${simulation.report?.name ?? "tu mascota"}. Está por la zona de la plaza.`, sender: "them", timestamp: nowTime(),
        }]);
      }, 2500);
      const t3 = setTimeout(() => {
        setMessages((prev) => [...prev, {
          id: 3, type: "image", content: "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=400&fit=crop", sender: "them", timestamp: nowTime(),
        }]);
      }, 4500);
      const t4 = setTimeout(() => {
        setSimulation((prev: Simulation) => ({ ...prev, stage: "awaiting-confirmation" }));
      }, 5500);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
    }

    if (stage === "location-sent") {
      const t1 = setTimeout(() => {
        setMessages((prev) => [...prev, {
          id: Date.now(), type: "location", content: "Carapeguá, Paraguay · -25.9833, -57.1500", sender: "them", timestamp: nowTime(),
        }]);
      }, 1200);
      const t2 = setTimeout(() => {
        setSimulation((prev: Simulation) => ({ ...prev, stage: "awaiting-home" }));
      }, 2700);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [isSimulation, simulation.stage, author.name, simulation.report?.name, setSimulation]);

  const sendMessage = (type: ChatMessage["type"], content: string) => {
    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
    setMessages((prev) => [...prev, { id: Date.now(), type, content, sender: "me", timestamp: time }]);
    setText("");
  };

  const handleSendText = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!text.trim()) return; sendMessage("text", text.trim()); };
  const handleSendImage = (event: React.ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; const url = URL.createObjectURL(file); sendMessage("image", url); event.target.value = ""; notify("Imagen enviada"); };
  const handleSendLocation = () => { sendMessage("location", "Carapeguá, Paraguay · -25.9833, -57.1500"); notify("Ubicación enviada"); };

  const renderMessage = (msg: ChatMessage) => {
    if (msg.type === "system") return (<div key={msg.id} className="flex justify-center px-6 py-2"><p className="max-w-[80%] rounded-xl bg-[#2B241D] px-4 py-2 text-center text-xs text-[#A89F91]">{msg.content}</p></div>);
    const isMe = msg.sender === "me";
    if (msg.type === "image") return (<div key={msg.id} className={`flex px-4 py-1 ${isMe ? "justify-end" : "justify-start"}`}><div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col`}><img src={msg.content} alt="Foto enviada" className={`rounded-2xl ${isMe ? "rounded-br-md bg-[#B85C38]" : "rounded-bl-md bg-[#2B241D]"} max-h-60 object-cover`} /><span className="mt-1 text-[10px] text-[#A89F91]">{msg.timestamp}</span></div></div>);
    if (msg.type === "location") return (<div key={msg.id} className={`flex px-4 py-1 ${isMe ? "justify-end" : "justify-start"}`}><div className={`max-w-[75%] rounded-2xl px-4 py-3 ${isMe ? "rounded-br-md bg-[#B85C38] text-white" : "rounded-bl-md bg-[#2B241D] text-[#FAF6EF]"}`}><div className="flex items-center gap-2"><Icon name="location" className="size-4 shrink-0" /><div><p className="text-sm font-semibold">Ubicación compartida</p><p className="text-xs opacity-80">Carapeguá, Paraguay</p></div></div><span className="mt-1 block text-right text-[10px] opacity-70">{msg.timestamp}</span></div></div>);
    return (<div key={msg.id} className={`flex px-4 py-1 ${isMe ? "justify-end" : "justify-start"}`}><div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${isMe ? "rounded-br-md bg-[#B85C38] text-white" : "rounded-bl-md bg-[#2B241D] text-[#FAF6EF]"}`}><p className="text-[15px] leading-snug">{msg.content}</p><span className="mt-1 block text-right text-[10px] opacity-70">{msg.timestamp}</span></div></div>);
  };

  const showConfirmationBanner = isSimulation && simulation.stage === "awaiting-confirmation";
  const showHomeBanner = isSimulation && simulation.stage === "awaiting-home";
  const showResolvedBanner = isSimulation && simulation.stage === "resolved";

  return (
    <Frame>
      <header className="flex h-[64px] shrink-0 items-center gap-3 border-b border-[#2F2821] px-4">
        <button type="button" onClick={() => navigate("home")} aria-label="Volver" className="grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="back" className="size-6" /></button>
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#B85C38]/20 text-sm font-semibold text-[#B85C38]">{author.initials}</span>
          <div className="flex flex-col"><span className="font-heading text-base font-semibold text-[#FAF6EF]">{author.name}</span><span className="text-xs text-[#A89F91]">En línea</span></div>
        </div>
      </header>

      {showConfirmationBanner && (
        <div className="border-b border-[#40362D] bg-[#2B241D] px-4 py-3">
          <p className="mb-2 text-center text-xs font-medium text-[#FAF6EF]">¿Es esta tu mascota?</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => onSimulationAction("confirm")} className="flex-1 rounded-lg bg-[#16A34A] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]">
              Sí, es mía
            </button>
            <button type="button" onClick={() => onSimulationAction("reject")} className="flex-1 rounded-lg border border-[#DC2626] py-2.5 text-sm font-semibold text-[#DC2626] transition-colors hover:bg-[#DC2626]/10">
              No es mía
            </button>
          </div>
        </div>
      )}

      {showHomeBanner && (
        <div className="border-b border-[#40362D] bg-[#2B241D] px-4 py-3">
          <p className="mb-2 text-center text-xs font-medium text-[#FAF6EF]">¿Ya está tu mascota en casa?</p>
          <button type="button" onClick={() => onSimulationAction("home")} className="w-full rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]">
            ✓ Ya está en casa
          </button>
        </div>
      )}

      {showResolvedBanner && (
        <div className="border-b border-[#40362D] bg-[#2563EB]/15 px-4 py-3">
          <div className="flex items-center justify-center gap-2 text-sm font-semibold text-[#2563EB]">
            <Icon name="check" className="size-5" />
            ¡Reporte resuelto! Tu mascota está en casa
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-y-auto py-4">{messages.map(renderMessage)}</div>

      <form onSubmit={handleSendText} className="flex items-center gap-2 border-t border-[#40362D] bg-[#1A1612] px-3 py-3">
        <label className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-[#B85C38] transition-colors hover:bg-[#2B241D]" aria-label="Enviar imagen"><input type="file" accept="image/*" className="sr-only" onChange={handleSendImage} /><Icon name="camera" /></label>
        <button type="button" onClick={handleSendLocation} aria-label="Enviar ubicación" className="grid size-10 shrink-0 place-items-center rounded-full text-[#B85C38] transition-colors hover:bg-[#2B241D]"><Icon name="location" /></button>
        <input value={text} onChange={(e) => setText(e.target.value)} className="h-11 flex-1 rounded-xl border border-[#4B4035] bg-[#2B241D] px-4 text-[15px] text-[#FAF6EF] outline-none placeholder:text-[#A89F91] focus:border-[#B85C38]" placeholder="Escribe un mensaje..." aria-label="Escribir mensaje" />
        <button type="submit" disabled={!text.trim()} aria-label="Enviar mensaje" className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors ${text.trim() ? "bg-[#B85C38] text-white hover:bg-[#C96944]" : "bg-[#2B241D] text-[#A89F91] cursor-not-allowed"}`}><Icon name="send" /></button>
      </form>
    </Frame>
  );
}

// --- ALERTS ---
function Alerts({ navigate, notify, simulation }: { navigate: (r: Route) => void; notify: (m: string) => void; simulation: Simulation }) {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const hasContact = simulation.active && simulation.stage !== "idle" && simulation.stage !== "resolved";
  const partner = simulation.chatPartner;

  return (
    <Frame>
      <header className="flex h-[76px] items-center justify-between border-b border-[#2F2821] px-6">
        <h1 className="font-heading text-2xl font-semibold text-[#FAF6EF]">Alertas</h1>
        <button type="button" onClick={() => notify("Todas las alertas están leídas")} className="text-sm font-semibold text-[#B85C38]">Marcar leídas</button>
      </header>
      <div className="flex flex-1 flex-col px-6 pb-[76px]">
        <div role="tablist" className="mt-5 flex gap-3">
          {(["all", "unread"] as const).map((value) => (<button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={`h-10 flex-1 rounded-lg text-sm font-semibold ${tab === value ? "bg-[#B85C38] text-white" : "border border-[#40362D] bg-[#2B241D] text-[#FAF6EF]"}`}>{value === "all" ? "Todas" : "Sin leer"}</button>))}
        </div>

        {hasContact && tab === "all" && partner ? (
          <div className="mt-5">
            <button type="button" onClick={() => navigate({ name: "chat", author: partner })} className="flex w-full items-start gap-3 rounded-xl border border-[#B85C38]/40 bg-[#B85C38]/10 p-4 text-left transition-colors hover:bg-[#B85C38]/20">
              <div className="grid size-12 shrink-0 place-items-center rounded-full bg-[#B85C38] text-white"><Icon name="message" className="size-6" /></div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-base font-semibold text-[#FAF6EF]">¡Alguien contactó sobre {simulation.report?.name}!</h3>
                  <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold text-white">NUEVO</span>
                </div>
                <p className="mt-1 text-sm text-[#FAF6EF]"><strong>{partner.name}</strong> dice haber encontrado a tu mascota</p>
                <p className="mt-1 text-xs text-[#A89F91]">Toca para ver el chat y confirmar</p>
              </div>
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center pb-10 text-center">
            <div className="mb-6 grid size-20 place-items-center rounded-full border border-[#40362D] bg-[#2B241D] text-[#B85C38]"><Icon name="bell" className="size-10" /></div>
            <h2 className="font-heading text-xl font-semibold text-[#FAF6EF]">{tab === "all" ? "No tienes alertas por aquí" : "Estás al día"}</h2>
            <p className="mt-3 text-sm text-[#A89F91]">{tab === "all" ? "Recibirás alertas cuando haya reportes cerca de ti." : "No tienes alertas sin leer."}</p>
          </div>
        )}
      </div>
      <BottomNav active="alerts" navigate={navigate} unreadMessages={hasContact ? 1 : 0} />
    </Frame>
  );
}

// --- MESSAGES ---
function Messages({ navigate, simulation }: { navigate: (r: Route) => void; simulation: Simulation }) {
  const hasContact = simulation.active && simulation.stage !== "idle" && simulation.stage !== "resolved";
  const partner = simulation.chatPartner;
  return (
    <Frame>
      <header className="flex h-[76px] items-center border-b border-[#2F2821] px-6"><h1 className="font-heading text-2xl font-semibold text-[#FAF6EF]">Mensajes</h1></header>
      <div className="flex flex-1 flex-col px-6 pb-[110px]">
        {hasContact && partner ? (
          <button type="button" onClick={() => navigate({ name: "chat", author: partner })} className="mt-5 flex items-center gap-3 rounded-xl border border-[#40362D] bg-[#2B241D] p-4 text-left transition-colors hover:border-[#B85C38]/50">
            <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-[#B85C38]/20 text-sm font-semibold text-[#B85C38]">{partner.initials}</span>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-semibold text-[#FAF6EF]">{partner.name}</h3>
                <span className="text-[10px] text-[#A89F91]">Ahora</span>
              </div>
              <p className="mt-0.5 line-clamp-1 text-sm text-[#A89F91]">Sobre tu mascota {simulation.report?.name}</p>
            </div>
            <span className="grid size-5 place-items-center rounded-full bg-[#B85C38] text-[10px] font-bold text-white">1</span>
          </button>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="mb-6 grid size-20 place-items-center rounded-full border border-[#40362D] bg-[#2B241D] text-[#B85C38]"><Icon name="message" className="size-10" /></div>
            <h2 className="font-heading text-xl font-semibold text-[#FAF6EF]">Aún no tienes conversaciones</h2>
            <p className="mt-3 text-sm text-[#A89F91]">Contacta a los dueños de mascotas desde sus reportes.</p>
            <button type="button" onClick={() => navigate("home")} className="mt-6 rounded-xl bg-[#B85C38] px-5 py-3 text-sm font-semibold text-white">Explorar reportes</button>
          </div>
        )}
      </div>
      <BottomNav active="messages" navigate={navigate} />
    </Frame>
  );
}

// --- PROFILE ---
const profileSeedReports: Report[] = [
  {
    name: "Rocky",
    description: "Bulldog francés color fuego, muy juguetón. Se escapó del patio el fin de semana.",
    status: "Perdida",
    color: "#DC2626",
    distance: "A 4.5 km de ti",
    position: "left",
    imageUrl: "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400&h=400&fit=crop",
    author: { initials: "AP", name: "Alex Peralta" },
    phone: "0986543483",
  },
  {
    name: "Coco",
    description: "Caniche blanco, muy asustadizo. Tenía un moño rojo cuando se le vio por última vez.",
    status: "Encontrado",
    color: "#16A34A",
    distance: "A 1.2 km de ti",
    position: "center",
    imageUrl: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=400&h=400&fit=crop",
    author: { initials: "AP", name: "Alex Peralta" },
    phone: "0986543483",
  },
];

function Profile({ navigate, notify, lastPublishedReport }: { navigate: (r: Route) => void; notify: (m: string) => void; lastPublishedReport: Report | null }) {
  const [dialog, setDialog] = useState<"reports" | null>(null);
  const [reports, setReports] = useState<Report[]>(() => (lastPublishedReport ? [lastPublishedReport, ...profileSeedReports] : [...profileSeedReports]));
  const [pendingDelete, setPendingDelete] = useState<Report | null>(null);
  const actions: { label: string; icon: IconName; danger?: boolean; action: () => void; }[] = [
    { label: "Editar perfil", icon: "person", action: () => navigate("edit-profile") },
    { label: "Mis reportes", icon: "paw", action: () => setDialog("reports") },
    { label: "Notificaciones", icon: "bell", action: () => navigate("notifications") },
    { label: "Configuración", icon: "gear", action: () => navigate("settings") },
    { label: "Cerrar sesión", icon: "logout", danger: true, action: () => navigate("login") },
  ];
  return (
    <Frame>
      <header className="flex flex-col items-center bg-[#2B241D] px-8 pb-7 pt-8 text-center">
        <div className="grid size-[100px] place-items-center rounded-full border-4 border-[#D57A56]/20 bg-[#B85C38] font-heading text-4xl font-semibold text-white">AP</div>
        <h1 className="mt-4 font-heading text-[22px] font-semibold text-[#FAF6EF]">Alex Peralta</h1>
        <p className="mt-1 text-sm text-[#A89F91]">alexperalta0321@gmail.com</p>
        <button type="button" onClick={() => navigate("edit-profile")} className="mt-5 rounded-lg border border-[#B85C38] px-6 py-3 text-sm font-semibold text-[#FAF6EF]">Editar perfil</button>
      </header>
      <div className="mx-6 mt-4 overflow-hidden rounded-xl border border-[#40362D] bg-[#2B241D]">
        {actions.map((item, index) => (<button key={item.label} type="button" onClick={item.action} className={`group flex min-h-[60px] w-full items-center gap-4 px-4 text-left hover:bg-[#372E25] ${index < actions.length - 1 ? "border-b border-[#1A1612]" : ""}`}>
          <span className={`relative grid size-8 place-items-center rounded-lg ${item.danger ? "bg-[#DC2626]/10 text-[#DC2626]" : "bg-[#B85C38]/10 text-[#B85C38]"}`}><Icon name={item.icon} /></span>
          <span className={`flex-1 font-medium ${item.danger ? "text-[#DC2626]" : "text-[#FAF6EF]"}`}>{item.label}</span>
          <Icon name="chevron" className={`size-5 ${item.danger ? "text-[#DC2626]/70" : "text-[#A89F91]"}`} />
        </button>))}
      </div>
      <BottomNav active="profile" navigate={navigate} />
      {dialog === "reports" && !pendingDelete && (
        <Modal title="Mis reportes" close={() => setDialog(null)}>
          {reports.length > 0 ? (
            <div className="mt-4 flex max-h-[60vh] flex-col gap-3 overflow-y-auto">
              {reports.map((report, index) => (
                <div key={report.name + index} className="rounded-xl border border-[#40362D] bg-[#1A1612] p-4">
                  <div className="flex items-start gap-3">
                    <img src={report.imageUrl} alt={report.name} className="size-16 shrink-0 rounded-lg object-cover" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-heading text-base font-semibold text-[#FAF6EF]">{report.name}</h4>
                        <span className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: report.color }}>{report.status}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[#A89F91]">{report.description}</p>
                      {report.phone && <p className="mt-1 text-xs text-[#A89F91]">Tel: {report.phone}</p>}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => notify("Función en desarrollo")} className="flex h-10 flex-1 items-center justify-center rounded-xl border border-[#B85C38] text-sm font-semibold text-[#FAF6EF] transition-colors hover:bg-[#B85C38]/10">Editar</button>
                    <button type="button" onClick={() => setPendingDelete(report)} className="flex h-10 flex-1 items-center justify-center rounded-xl border border-[#DC2626] text-sm font-semibold text-[#DC2626] transition-colors hover:bg-[#DC2626]/10">Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div><p className="mt-4 text-sm text-[#A89F91]">Todavía no has publicado reportes.</p><button type="button" onClick={() => { setDialog(null); navigate("map"); }} className="mt-5 h-11 w-full rounded-xl bg-[#B85C38] font-semibold text-white">Crear reporte</button></div>
          )}
        </Modal>
      )}
      {pendingDelete && (
        <Modal title="Eliminar reporte" close={() => setPendingDelete(null)}>
          <p className="mt-4 text-sm text-[#A89F91]">¿Seguro que quieres eliminar el reporte de <span className="font-semibold text-[#FAF6EF]">{pendingDelete.name}</span>? Esta acción no se puede deshacer.</p>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => setPendingDelete(null)} className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#4B4035] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]">Cancelar</button>
            <button type="button" onClick={() => { setReports((prev) => prev.filter((r) => r !== pendingDelete)); setPendingDelete(null); notify("Reporte eliminado"); }} className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#DC2626] font-semibold text-white transition-colors hover:bg-[#B91C1C]">Sí, eliminar</button>
          </div>
        </Modal>
      )}
    </Frame>
  );
}

// --- EDIT PROFILE ---
function EditProfileScreen({ navigate, notify }: { navigate: (r: Route) => void; notify: (m: string) => void }) {
  const [name, setName] = useState("Alex Peralta");
  const [phone, setPhone] = useState("0986543483");
  const dirty = name !== "Alex Peralta" || phone !== "0986543483";

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate("profile");
    notify("Cambios guardados");
  };

  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-center border-b border-[#2F2821] px-6">
        <button type="button" onClick={() => navigate("profile")} aria-label="Volver" className="absolute left-4 grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="back" className="size-6" /></button>
        <h1 className="font-heading text-xl font-semibold text-[#FAF6EF]">Editar perfil</h1>
      </header>
      <form id="edit-profile-form" onSubmit={save} className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pb-[96px] pt-6">
        <div className="flex flex-col items-center gap-4">
          <div className="grid size-[100px] place-items-center rounded-full border-4 border-[#B85C38] bg-[#B85C38]/15 font-heading text-4xl font-semibold text-[#B85C38]">AP</div>
          <button type="button" onClick={() => notify("Función en desarrollo")} className="flex h-11 items-center gap-2 rounded-xl border border-[#B85C38] px-5 text-sm font-semibold text-[#FAF6EF] transition-colors hover:bg-[#B85C38]/10"><Icon name="camera" className="size-5" />Cambiar foto</button>
        </div>
        <section className="flex flex-col gap-2">
          <label className="text-sm text-[#A89F91]">Nombre completo</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Tu nombre" />
        </section>
        <section className="flex flex-col gap-2">
          <label className="text-sm text-[#A89F91]">Teléfono de contacto</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" className={inputClass} placeholder="+595 981 000 000" />
          <p className="text-xs text-[#756D62]">Opcional. Se mostrará en los pósters que compartas.</p>
        </section>
      </form>
      <div className="absolute inset-x-0 bottom-0 z-20 border-t border-[#40362D] bg-[#1A1612]/95 px-6 py-3 backdrop-blur-md">
        <button type="submit" form="edit-profile-form" disabled={!dirty} className={`h-[52px] w-full rounded-xl text-base font-semibold transition-colors ${dirty ? "bg-[#B85C38] text-white shadow-lg shadow-[#B85C38]/15 hover:bg-[#C96944]" : "cursor-not-allowed bg-[#40362D] text-[#A89F91]"}`}>Guardar cambios</button>
      </div>
    </Frame>
  );
}

// --- NOTIFICATIONS ---
function NotificationsScreen({ navigate, notify }: { navigate: (r: Route) => void; notify: (m: string) => void }) {
  const [distance, setDistance] = useState<"1" | "3" | "5" | "10" | "all">("all");
  const [types, setTypes] = useState({ lost: true, sighted: true, found: true, resolved: true });

  const ranges = [
    { value: "1", number: "1 km", label: "Muy cerca de ti" },
    { value: "3", number: "3 km", label: "Cerca de ti" },
    { value: "5", number: "5 km", label: "A tu alrededor" },
    { value: "10", number: "10 km", label: "Zona amplia" },
  ] as const;

  const typeList: { key: keyof typeof types; label: string; dot: string }[] = [
    { key: "lost", label: "Mascotas perdidas", dot: "#DC2626" },
    { key: "sighted", label: "Mascotas avistadas", dot: "#F59E0B" },
    { key: "found", label: "Mascotas encontradas", dot: "#16A34A" },
    { key: "resolved", label: "Búsquedas resueltas", dot: "#2563EB" },
  ];

  const toggleType = (key: keyof typeof types) => setTypes((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-center border-b border-[#2F2821] px-6">
        <button type="button" onClick={() => navigate("profile")} aria-label="Volver" className="absolute left-4 grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="back" className="size-6" /></button>
        <h1 className="font-heading text-xl font-semibold text-[#FAF6EF]">Notificaciones</h1>
      </header>
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 pb-[96px] pt-5">
        <section>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B85C38]">Rango</p>
          <h2 className="mt-1 font-heading text-xl font-semibold text-[#FAF6EF]">¿A qué distancia te avisamos?</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {ranges.map((range) => {
              const selected = distance === range.value;
              return (
                <button key={range.value} type="button" onClick={() => setDistance(range.value)} className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${selected ? "border-[#B85C38] bg-[#B85C38]/10" : "border-[#40362D] bg-[#2B241D] hover:bg-[#372E25]"}`}>
                  <span className="font-heading text-2xl font-semibold text-[#FAF6EF]">{range.number}</span>
                  <span className="text-xs text-[#A89F91]">{range.label}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setDistance("all")} className={`mt-3 flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${distance === "all" ? "border-[#B85C38] bg-[#B85C38]/10" : "border-[#40362D] bg-[#2B241D] hover:bg-[#372E25]"}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#B85C38] text-white"><Icon name="globe" /></span>
            <span className="flex-1">
              <span className="block font-heading text-base font-semibold text-[#FAF6EF]">Todas las distancias</span>
              <span className="block text-xs text-[#A89F91]">Cualquier distancia</span>
            </span>
            {distance === "all" && <Icon name="check" className="size-5 text-[#B85C38]" />}
          </button>
        </section>

        <section>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B85C38]">Tipos</p>
          <h2 className="mt-1 font-heading text-xl font-semibold text-[#FAF6EF]">¿Qué te queremos avisar?</h2>
          <div className="mt-3 flex flex-col gap-2">
            {typeList.map((item) => (
              <button key={item.key} type="button" onClick={() => toggleType(item.key)} className="flex items-center gap-3 rounded-xl border border-[#40362D] bg-[#2B241D] px-4 py-4 text-left transition-colors hover:bg-[#372E25]">
                <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: item.dot }} />
                <span className="flex-1 font-medium text-[#FAF6EF]">{item.label}</span>
                <span className={`grid size-6 place-items-center rounded-md border ${types[item.key] ? "border-[#B85C38] bg-[#B85C38] text-white" : "border-[#4B4035]"}`}>{types[item.key] && <Icon name="check" className="size-4" />}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-20 border-t border-[#40362D] bg-[#1A1612]/95 px-6 py-3 backdrop-blur-md">
        <button type="button" onClick={() => notify("Preferencias de notificación guardadas")} className="h-[52px] w-full rounded-xl bg-[#B85C38] text-base font-semibold text-white shadow-lg shadow-[#B85C38]/15 transition-colors hover:bg-[#C96944]">Guardar cambios</button>
      </div>
    </Frame>
  );
}

// --- SETTINGS ---
function SettingsScreen({ navigate, notify }: { navigate: (r: Route) => void; notify: (m: string) => void }) {
  const [theme, setTheme] = useState<"light" | "dark" | "auto">("auto");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const themeOptions: { value: "light" | "dark" | "auto"; label: string; icon: IconName }[] = [
    { value: "light", label: "Claro", icon: "sun" },
    { value: "dark", label: "Oscuro", icon: "moon" },
    { value: "auto", label: "Automático (del sistema)", icon: "device" },
  ];

  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-center border-b border-[#2F2821] px-6">
        <button type="button" onClick={() => navigate("profile")} aria-label="Volver" className="absolute left-4 grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="back" className="size-6" /></button>
        <h1 className="font-heading text-xl font-semibold text-[#FAF6EF]">Configuración</h1>
      </header>
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 pb-8 pt-5">
        <section>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B85C38]">Apariencia</p>
          <h2 className="mt-1 font-heading text-xl font-semibold text-[#FAF6EF]">Tema de la app</h2>
          <p className="mt-1 text-sm text-[#A89F91]">Elige cómo quieres ver la app</p>
          <div className="mt-3 flex flex-col gap-2">
            {themeOptions.map((option) => {
              const selected = theme === option.value;
              return (
                <button key={option.value} type="button" onClick={() => setTheme(option.value)} className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${selected ? "border-[#B85C38] bg-[#B85C38]/10" : "border-[#40362D] bg-[#2B241D] hover:bg-[#372E25]"}`}>
                  <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${selected ? "bg-[#B85C38]/20 text-[#B85C38]" : "bg-[#1A1612] text-[#A89F91]"}`}><Icon name={option.icon} /></span>
                  <span className="flex-1 font-medium text-[#FAF6EF]">{option.label}</span>
                  <span className={`grid size-5 place-items-center rounded-full border-2 ${selected ? "border-[#B85C38]" : "border-[#6E655A]"}`}>{selected && <span className="size-2.5 rounded-full bg-[#B85C38]" />}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B85C38]">Cuenta</p>
          <button type="button" onClick={() => setConfirmDelete(true)} className="mt-3 flex w-full items-center gap-3 rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-4 text-left transition-colors hover:bg-[#DC2626]/15">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#DC2626]/15 text-[#DC2626]"><Icon name="alert" /></span>
            <span className="flex-1">
              <span className="block font-heading text-base font-semibold text-[#DC2626]">Eliminar mi cuenta</span>
              <span className="block text-xs text-[#A89F91]">Esta acción es irreversible. Se borrarán todos tus reportes y datos.</span>
            </span>
          </button>
        </section>

        <section>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B85C38]">Soporte</p>
          <button type="button" onClick={() => notify("Función en desarrollo")} className="mt-3 flex w-full items-center gap-3 rounded-xl border border-[#40362D] bg-[#2B241D] p-4 text-left transition-colors hover:bg-[#372E25]">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#B85C38]/15 text-[#B85C38]"><Icon name="mail" /></span>
            <span className="flex-1">
              <span className="block font-heading text-base font-semibold text-[#FAF6EF]">Contacto y soporte</span>
              <span className="block text-xs text-[#A89F91]">¿Tienes problemas o sugerencias? Escríbenos</span>
            </span>
            <Icon name="chevron" className="size-5 text-[#A89F91]" />
          </button>
        </section>

        <section>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B85C38]">Acerca de</p>
          <div className="mt-3 flex flex-col items-center rounded-2xl border border-[#40362D] bg-[#2B241D] p-6 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-[#B85C38]/15 text-[#B85C38]"><Icon name="paw" className="size-8" /></span>
            <h3 className="mt-3 font-heading text-base font-semibold text-[#FAF6EF]">Buscando Huellas</h3>
            <p className="mt-1 text-xs text-[#A89F91]">Comunidad de mascotas de Carapeguá, Paraguay</p>
          </div>
        </section>
      </div>

      {confirmDelete && (
        <Modal title="Eliminar mi cuenta" close={() => setConfirmDelete(false)}>
          <p className="mt-4 text-sm text-[#A89F91]">Esta acción es irreversible. Se borrarán todos tus reportes y datos.</p>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => setConfirmDelete(false)} className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#4B4035] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]">Cancelar</button>
            <button type="button" onClick={() => { setConfirmDelete(false); navigate("login"); notify("Cuenta eliminada"); }} className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#DC2626] font-semibold text-white transition-colors hover:bg-[#B91C1C]">Sí, eliminar</button>
          </div>
        </Modal>
      )}
    </Frame>
  );
}

// --- MODERATION ---
type Complaint = { report: Report; reason: string; reportedBy: string; reportedAt: string };

const moderationSeedReports: Report[] = [
  {
    name: "Zuko",
    description: "Poodle mediano color beige, collar azul. Se perdió cerca de la plaza principal.",
    status: "Perdida",
    color: "#DC2626",
    distance: "A 1.8 km de ti",
    position: "left",
    imageUrl: "https://images.unsplash.com/photo-1616149446223-b1b3a5a0f4f8?w=400&h=400&fit=crop",
    author: { initials: "MG", name: "María González" },
    phone: "0981122334",
  },
  {
    name: "Fideo",
    description: "Perro salchicha marrón, muy cariñoso. Ya volvió a casa con su familia.",
    status: "Resuelta",
    color: "#2563EB",
    distance: "A 0.8 km de ti",
    position: "center",
    imageUrl: "https://images.unsplash.com/photo-1612195583950-b8fd34c87093?w=400&h=400&fit=crop",
    author: { initials: "LR", name: "Lucía Rojas" },
    phone: "0971445566",
  },
  {
    name: "Chase",
    description: "Border collie blanco y negro, muy activo. Se escapó durante una tormenta.",
    status: "Perdida",
    color: "#DC2626",
    distance: "A 3.2 km de ti",
    position: "right",
    imageUrl: "https://images.unsplash.com/photo-1503256207526-0d5d80fa2f47?w=400&h=400&fit=crop",
    author: { initials: "JP", name: "José Pereira" },
    phone: "0991778899",
  },
  {
    name: "Chocolate",
    description: "Pug beige con arnés negro. Se perdió por el barrio San Roque.",
    status: "Perdida",
    color: "#DC2626",
    distance: "A 2.1 km de ti",
    position: "left",
    imageUrl: "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=400&h=400&fit=crop",
    author: { initials: "SV", name: "Sofía Vera" },
    phone: "0985332211",
  },
  {
    name: "Salem",
    description: "Gato negro de ojos verdes, muy tímido. No tiene collar.",
    status: "Perdida",
    color: "#DC2626",
    distance: "A 1.1 km de ti",
    position: "center",
    imageUrl: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400&h=400&fit=crop",
    author: { initials: "AC", name: "Ana Cardozo" },
    phone: "0976554433",
  },
];

function ModerationScreen({
  navigate,
  notify,
  reports,
  complaints,
  onDelete,
  onDismissComplaint,
}: {
  navigate: (r: Route) => void;
  notify: (m: string) => void;
  reports: Report[];
  complaints: Complaint[];
  onDelete: (report: Report) => void;
  onDismissComplaint: (report: Report) => void;
}) {
  const [tab, setTab] = useState<"all" | "flagged">("all");
  const [filter, setFilter] = useState<"all" | "Perdida" | "Avistada" | "Encontrado" | "Resuelta">("all");
  const [pendingDelete, setPendingDelete] = useState<Report | null>(null);

  const isFlagged = (report: Report) => complaints.some((c) => c.report === report);
  const activeCount = reports.filter((r) => r.status !== "Resuelta" && !isFlagged(r)).length;
  const flaggedCount = reports.filter((r) => isFlagged(r)).length;
  const resolvedCount = reports.filter((r) => r.status === "Resuelta").length;
  const filtered = reports.filter((r) => (filter === "all" ? true : r.status === filter));

  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-center border-b border-[#2F2821] px-6">
        <div className="w-10" />
        <h1 className="flex-1 text-center font-heading text-2xl font-semibold text-[#FAF6EF]">Moderación</h1>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => notify("Datos actualizados")} aria-label="Actualizar" className="grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]"><Icon name="refresh" className="size-5" /></button>
          <button type="button" onClick={() => navigate("login")} aria-label="Salir" className="grid size-10 place-items-center rounded-full text-[#A89F91] transition-colors hover:bg-[#2B241D] hover:text-[#FAF6EF]"><Icon name="logout" /></button>
        </div>
      </header>

      <div className="flex border-b border-[#40362D] px-4">
        <button type="button" onClick={() => setTab("all")} className={`flex flex-1 items-center justify-center gap-2 border-b-2 py-3 text-sm font-semibold transition-colors ${tab === "all" ? "border-[#B85C38] text-[#FAF6EF]" : "border-transparent text-[#A89F91]"}`}>Todos los reportes</button>
        <button type="button" onClick={() => setTab("flagged")} className={`flex flex-1 items-center justify-center gap-2 border-b-2 py-3 text-sm font-semibold transition-colors ${tab === "flagged" ? "border-[#B85C38] text-[#FAF6EF]" : "border-transparent text-[#A89F91]"}`}>
          Reportados por comunidad
          {complaints.length > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold text-white">{complaints.length}</span>}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4">
        {tab === "all" ? (
          <>
            <div className="grid grid-cols-3 gap-2">
              {[{ label: "Activos", value: activeCount, color: "#16A34A" }, { label: "Denunciados", value: flaggedCount, color: "#DC2626" }, { label: "Resueltos", value: resolvedCount, color: "#2563EB" }].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-[#40362D] bg-[#2B241D] p-3 text-center">
                  <p className="font-heading text-2xl font-semibold" style={{ color: stat.color }}>{stat.value}</p>
                  <p className="mt-1 text-[11px] text-[#A89F91]">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {(["all", "Perdida", "Avistada", "Encontrado", "Resuelta"] as const).map((value) => {
                const label = value === "all" ? "Todos" : value === "Perdida" ? "Perdidas" : value === "Avistada" ? "Avistadas" : value === "Encontrado" ? "Encontradas" : "Resueltas";
                const active = filter === value;
                return <button key={value} type="button" onClick={() => setFilter(value)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${active ? "bg-[#B85C38] text-white" : "border border-[#40362D] bg-[#2B241D] text-[#A89F91] hover:bg-[#372E25]"}`}>{label}</button>;
              })}
            </div>

            <div className="mt-5">
              <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#B85C38]">Cola de revisión</p>
              <div className="mt-1 flex items-center justify-between">
                <h2 className="font-heading text-xl font-semibold text-[#FAF6EF]">Reportes recientes</h2>
                <span className="grid min-w-6 place-items-center rounded-full bg-[#B85C38]/15 px-2 py-0.5 text-xs font-semibold text-[#B85C38]">{filtered.length}</span>
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-3">
              {filtered.map((report, index) => (
                <div key={report.name + index} className="flex gap-3 rounded-xl border border-[#40362D] bg-[#2B241D] p-3">
                  <img src={report.imageUrl} alt={report.name} className="size-20 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-heading text-lg font-semibold text-[#FAF6EF]">{report.name}</h3>
                      <span className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: `${report.color}22`, color: report.color }}>{report.status}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#A89F91]">{report.description}</p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    <button type="button" onClick={() => notify("Función en desarrollo")} aria-label="Editar" className="grid size-9 place-items-center rounded-lg bg-[#B85C38]/15 text-[#B85C38] transition-colors hover:bg-[#B85C38]/25"><Icon name="pencil" className="size-4" /></button>
                    <button type="button" onClick={() => setPendingDelete(report)} aria-label="Eliminar" className="grid size-9 place-items-center rounded-lg bg-[#DC2626]/15 text-[#DC2626] transition-colors hover:bg-[#DC2626]/25"><Icon name="trash" className="size-4" /></button>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && <p className="py-8 text-center text-sm text-[#A89F91]">No hay reportes para este filtro.</p>}
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl border border-[#40362D] bg-[#2B241D] p-4">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#DC2626]/15 text-[#DC2626]"><Icon name="flag" /></span>
                <div>
                  <h2 className="font-heading text-lg font-semibold text-[#FAF6EF]">Publicaciones denunciadas por la comunidad</h2>
                  <p className="mt-1 text-sm text-[#A89F91]">Revisa y toma acción sobre los reportes recibidos.</p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {complaints.map((complaint, index) => (
                <div key={complaint.report.name + index} className="rounded-xl border border-[#40362D] bg-[#2B241D] p-4">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#DC2626]/15 px-2 py-1 text-[10px] font-bold text-[#DC2626]"><Icon name="flag" className="size-3" />Reportado</span>
                  <div className="mt-3 flex gap-3">
                    <img src={complaint.report.imageUrl} alt={complaint.report.name} className="size-20 shrink-0 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-heading text-lg font-semibold text-[#FAF6EF]">{complaint.report.name}</h3>
                        <span className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: `${complaint.report.color}22`, color: complaint.report.color }}>{complaint.report.status}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#A89F91]">{complaint.report.description}</p>
                    </div>
                  </div>
                  <div className="mt-3 rounded-lg border border-[#40362D] bg-[#1A1612] p-3">
                    <p className="text-xs text-[#A89F91]"><span className="font-semibold text-[#FAF6EF]">Motivo del reporte:</span> {complaint.reason}</p>
                    <p className="mt-1 text-[11px] text-[#756D62]">Reportado hace un momento por {complaint.reportedBy}</p>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    <button type="button" onClick={() => navigate({ name: "report-detail", report: complaint.report, from: "moderation" })} className="flex h-9 items-center justify-center gap-1 rounded-lg bg-[#FAF6EF]/10 text-xs font-semibold text-[#FAF6EF] hover:bg-[#FAF6EF]/15"><Icon name="eye" className="size-4" />Ver</button>
                    <button type="button" onClick={() => notify("Función en desarrollo")} className="flex h-9 items-center justify-center gap-1 rounded-lg bg-[#B85C38]/15 text-xs font-semibold text-[#B85C38] hover:bg-[#B85C38]/25"><Icon name="pencil" className="size-4" />Editar</button>
                    <button type="button" onClick={() => setPendingDelete(complaint.report)} className="flex h-9 items-center justify-center gap-1 rounded-lg bg-[#DC2626]/15 text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/25"><Icon name="trash" className="size-4" />Eliminar</button>
                    <button type="button" onClick={() => { onDismissComplaint(complaint.report); notify("Denuncia desestimada"); }} className="flex h-9 items-center justify-center gap-1 rounded-lg bg-[#16A34A]/15 text-xs font-semibold text-[#16A34A] hover:bg-[#16A34A]/25"><Icon name="check" className="size-4" />Desestimar</button>
                  </div>
                </div>
              ))}
              {complaints.length === 0 && <p className="py-8 text-center text-sm text-[#A89F91]">No hay denuncias pendientes.</p>}
            </div>
          </>
        )}
      </div>

      {pendingDelete && (
        <Modal title="Eliminar reporte" close={() => setPendingDelete(null)}>
          <p className="mt-4 text-sm text-[#A89F91]">¿Seguro que quieres eliminar el reporte de <span className="font-semibold text-[#FAF6EF]">{pendingDelete.name}</span>? Esta acción no se puede deshacer.</p>
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => setPendingDelete(null)} className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#4B4035] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]">Cancelar</button>
            <button type="button" onClick={() => { onDelete(pendingDelete); setPendingDelete(null); notify("Reporte eliminado"); }} className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#DC2626] font-semibold text-white transition-colors hover:bg-[#B91C1C]">Sí, eliminar</button>
          </div>
        </Modal>
      )}
    </Frame>
  );
}

// --- FOUND MATCHES (flujo "Encontré una mascota") ---
type FoundMatch = {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  distance: string;
  matchPercent: number;
  author: { initials: string; name: string };
};

const foundMatches: FoundMatch[] = [
  {
    id: 1,
    name: "Fideo",
    description: "Perro salchicha macho, color marrón oscuro. Llevaba collar rojo y estaba asustado cerca de la terminal de ómnibus de Carapeguá.",
    imageUrl: "https://images.unsplash.com/photo-1612195583950-b8fd34c87093?w=800&h=800&fit=crop",
    distance: "0.8 km",
    matchPercent: 90,
    author: { initials: "LR", name: "Lucía Ramírez" },
  },
  {
    id: 2,
    name: "Chase",
    description: "Border collie macho de tamaño mediano, atlético y muy ágil. Pelaje negro en el lomo y blanco en el pecho, patas y hocico.",
    imageUrl: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=800&h=800&fit=crop",
    distance: "2.3 km",
    matchPercent: 60,
    author: { initials: "DM", name: "Diego Martínez" },
  },

];

function matchTier(percent: number) {
  if (percent > 75) return { label: "alta", color: "#16A34A" };
  if (percent >= 50) return { label: "media", color: "#F59E0B" };
  return { label: "baja", color: "#A89F91" };
}

function RetainModal({ onSelect, onClose }: { onSelect: (retained: boolean) => void; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/70" onClick={onClose}>
      <div className="w-full rounded-t-2xl border-t border-[#40362D] bg-[#2B241D] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-[#B85C38]/15 text-[#B85C38]">
          <Icon name="paw" className="size-8" />
        </div>
        <h3 className="text-center font-heading text-xl font-semibold text-[#FAF6EF]">¿Pudiste retener a la mascota?</h3>
        <p className="mt-2 text-center text-sm text-[#A89F91]">Tu respuesta actualizará el estado del reporte del dueño</p>
        <div className="mt-6 flex flex-col gap-3">
          <button type="button" onClick={() => onSelect(true)} className="flex items-center gap-3 rounded-xl border border-[#16A34A]/60 bg-[#16A34A]/15 p-4 text-left transition-all hover:bg-[#16A34A]/25">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#16A34A]/20 text-[#16A34A]">
              <Icon name="check" className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="font-heading text-base font-semibold text-[#16A34A]">Sí, la retuve</span>
              <span className="text-xs text-[#A89F91]">El reporte del dueño será "Encontrada"</span>
            </span>
          </button>
          <button type="button" onClick={() => onSelect(false)} className="flex items-center gap-3 rounded-xl border border-[#F59E0B]/60 bg-[#F59E0B]/15 p-4 text-left transition-all hover:bg-[#F59E0B]/25">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F59E0B]/20 text-[#F59E0B]">
              <Icon name="eye" className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="font-heading text-base font-semibold text-[#F59E0B]">No, solo la vi</span>
              <span className="text-xs text-[#A89F91]">El reporte del dueño será "Avistada"</span>
            </span>
          </button>
        </div>
        <button type="button" onClick={onClose} className="mt-4 w-full text-center text-sm text-[#A89F91] hover:text-[#FAF6EF]">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function FoundMatchesScreen({
  draft,
  navigate,
  notify,
  onPublish,
}: {
  draft: { name: string; description: string; photos: string[]; phone?: string };
  navigate: (r: Route) => void;
  notify: (m: string) => void;
  onPublish: (report: Report) => void;
}) {
  const [index, setIndex] = useState(0);
  const [askRetain, setAskRetain] = useState(false);

  const current: FoundMatch | undefined = foundMatches[index];

  const publishIndependently = () => {
    onPublish({
      name: draft.name || "Mascota sin nombre",
      description: draft.description,
      status: "Encontrado",
      color: "#16A34A",
      distance: "Recién publicado",
      position: "center",
      imageUrl: draft.photos[0] ?? "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=400&fit=crop",
      author: { initials: "AP", name: "Alex Peralta" },
      phone: draft.phone,
    });
  };

  const showNext = () => setIndex((prev) => prev + 1);

  const handleRetention = (retained: boolean) => {
    if (!current) return;
    setAskRetain(false);
    const ownerStatus = retained ? "Encontrada" : "Avistada";
    navigate({ name: "chat", author: current.author });
    notify(`Reporte de ${current.name} marcado como ${ownerStatus} para ${current.author.name}`);
  };

  return (
    <Frame>
      <header className="relative flex h-[64px] shrink-0 items-center justify-center border-b border-[#2F2821] px-6">
        <button type="button" onClick={publishIndependently} aria-label="Cerrar" className="absolute left-4 grid size-10 place-items-center rounded-full text-[#FAF6EF] transition-colors hover:bg-[#2B241D]">
          <Icon name="close" className="size-6" />
        </button>
        <h1 className="font-heading text-xl font-semibold text-[#FAF6EF]">¿Es alguna de estas?</h1>
      </header>

      {current ? (
        <>
          <div className="flex flex-1 flex-col overflow-y-auto px-5 pb-[150px] pt-4">
            <p className="text-sm text-[#A89F91]">Encontramos mascotas perdidas cercanas. ¿Alguna coincide?</p>

            <div className="mt-4 overflow-hidden rounded-2xl border border-[#40362D] bg-[#2B241D]">
              <img src={current.imageUrl} alt={`Foto de ${current.name}`} className="h-64 w-full object-cover" />
              <div className="p-5">
                <h2 className="font-heading text-2xl font-semibold text-[#FAF6EF]">{current.name}</h2>
                {(() => {
                  const tier = matchTier(current.matchPercent);
                  return (
                    <span
                      className="mt-2 inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold"
                      style={{ backgroundColor: `${tier.color}22`, color: tier.color, border: `1px solid ${tier.color}66` }}
                    >
                      Coincidencia {tier.label} ({current.matchPercent}%)
                    </span>
                  );
                })()}
                <p className="mt-3 line-clamp-3 text-sm text-[#A89F91]">{current.description}</p>
                <p className="mt-3 flex items-center gap-1 text-xs text-[#A89F91]">
                  <Icon name="location" className="size-4 text-[#B85C38]" />
                  A {current.distance} de distancia
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-center">
              <span className="rounded-full border border-[#40362D] bg-[#2B241D] px-4 py-1 text-xs font-medium text-[#A89F91]">
                {index + 1} de {foundMatches.length}
              </span>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-[#40362D] bg-[#1A1612]/95 px-4 py-3 backdrop-blur-md">
            <div className="flex gap-2">
              <button type="button" onClick={showNext} className="flex h-12 flex-1 items-center justify-center gap-1 rounded-xl border border-[#4B4035] bg-[#2B241D] text-[11px] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]">
                <Icon name="close" className="size-4" />
                No es esta
              </button>
              <button type="button" onClick={() => setAskRetain(true)} className="flex h-12 flex-1 items-center justify-center gap-1 rounded-xl bg-[#B85C38] text-[11px] font-semibold text-white shadow-lg shadow-[#B85C38]/15 transition-colors hover:bg-[#C96944]">
                <Icon name="check" className="size-4" />
                Sí, es esta
              </button>
              <button type="button" onClick={publishIndependently} className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#4B4035] bg-[#2B241D] text-[11px] font-semibold text-[#FAF6EF] transition-colors hover:bg-[#372E25]">
                Ninguna de esta
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="mb-6 grid size-20 place-items-center rounded-full border border-[#40362D] bg-[#2B241D] text-[#B85C38]">
            <Icon name="paw" className="size-10" />
          </div>
          <h2 className="font-heading text-xl font-semibold text-[#FAF6EF]">No hay más coincidencias</h2>
          <p className="mt-3 text-sm text-[#A89F91]">Ninguna de las mascotas cercanas coincide con la que encontraste.</p>
          <button type="button" onClick={publishIndependently} className="mt-6 h-12 rounded-xl bg-[#B85C38] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C96944]">
            Crear reporte independiente
          </button>
        </div>
      )}

      {askRetain && current && <RetainModal onSelect={handleRetention} onClose={() => setAskRetain(false)} />}
    </Frame>
  );
}

// --- APP ---
export default function App() {
  const [route, setRoute] = useState<Route>(() => (isMobilePreview ? parseMobileRoute(baseReports) : "home"));
  const [toast, setToast] = useState("");
  const [lastPublishedReport, setLastPublishedReport] = useState<Report | null>(null);
  const [simulation, setSimulation] = useState<Simulation>({ active: false, stage: "idle", report: null, chatPartner: null });
  const [moderationReports, setModerationReports] = useState<Report[]>(() => [...moderationSeedReports, ...baseReports]);
  const [complaints, setComplaints] = useState<Complaint[]>(() => moderationSeedReports[4] ? [{ report: moderationSeedReports[4], reason: "Es spam o está duplicado", reportedBy: "usuario", reportedAt: "hace un momento" }] : []);

  const navigate = (next: Route) => {
    setRoute(next);
    setToast("");
    if (isMobilePreview) {
      window.history.replaceState(null, "", routeToMobilePath(next, baseReports));
    } else if (typeof next === "string") {
      window.location.hash = next;
    }
  };
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2400); };
  const handleReport = (report: Report, reason: string) => {
    setComplaints((prev) => (prev.some((c) => c.report.name === report.name && c.reason === reason) ? prev : [{ report, reason, reportedBy: "usuario", reportedAt: "hace un momento" }, ...prev]));
  };
  const handleModerationDelete = (report: Report) => {
    setModerationReports((prev) => prev.filter((r) => r !== report));
    setComplaints((prev) => prev.filter((c) => c.report !== report));
  };
  const handleDismissComplaint = (report: Report) => {
    setComplaints((prev) => prev.filter((c) => c.report !== report));
  };

  const handlePublish = (report: Report) => {
    setLastPublishedReport(report);
    navigate("map");
    const msg = report.status === "Perdida" ? "Reporte de mascota perdida publicado" : report.status === "Encontrado" ? "Reporte de mascota encontrada publicado" : "Reporte de mascota avistada publicado";
    notify(msg);

    if (report.status === "Perdida") {
      const partner = { initials: "CF", name: "Carlos Fernández" };
      setSimulation({ active: true, stage: "contacted", report, chatPartner: partner });
      setTimeout(() => {
        notify(`¡${partner.name} contactó sobre ${report.name}!`);
      }, 3000);
    }
  };

  const handleSimulationAction = (action: "confirm" | "reject" | "home") => {
    if (!simulation.report) return;

    if (action === "confirm") {
      const updated: Report = { ...simulation.report, status: "Encontrada", color: "#16A34A" };
      setLastPublishedReport(updated);
      setSimulation((prev: Simulation) => ({ ...prev, stage: "location-sent", report: updated }));
      notify("¡Estado actualizado a Encontrada!");
    } else if (action === "reject") {
      setSimulation((prev: Simulation) => ({ ...prev, stage: "idle", active: false }));
      notify("Coincidencia descartada. Tu reporte sigue activo.");
    } else if (action === "home") {
      const resolved: Report = { ...simulation.report, status: "Resuelta", color: "#2563EB" };
      setLastPublishedReport(resolved);
      setSimulation((prev: Simulation) => ({ ...prev, stage: "resolved", report: resolved }));
      notify("🎉 ¡Reporte resuelto! Tu mascota está en casa");
    }
  };

  let screen: React.ReactNode;
  if (route === "login" || route === "register") screen = <AuthScreen register={route === "register"} navigate={navigate} notify={notify} />;
  else if (route === "home") screen = <Home navigate={navigate} myReport={lastPublishedReport} />;
  else if (route === "map") screen = <MapScreen navigate={navigate} notify={notify} myReport={lastPublishedReport} />;
  else if (route === "report-type") screen = <ReportTypeSelection navigate={navigate} />;
  else if (typeof route === "object" && route.name === "create-report") screen = <CreateReport reportType={route.reportType} navigate={navigate} notify={notify} onPublish={handlePublish} />;
  else if (typeof route === "object" && route.name === "found-matches") screen = <FoundMatchesScreen draft={route.draft} navigate={navigate} notify={notify} onPublish={handlePublish} />;
  else if (typeof route === "object" && route.name === "report-detail") screen = <ReportDetail report={route.report} navigate={navigate} notify={notify} onReport={handleReport} backTo={route.from === "moderation" ? "moderation" : "home"} />;
  else if (typeof route === "object" && route.name === "chat") screen = <ChatScreen author={route.author} navigate={navigate} notify={notify} simulation={simulation} setSimulation={setSimulation} onSimulationAction={handleSimulationAction} />;
  else if (route === "alerts") screen = <Alerts navigate={navigate} notify={notify} simulation={simulation} />;
  else if (route === "messages") screen = <Messages navigate={navigate} simulation={simulation} />;
  else if (route === "profile") screen = <Profile navigate={navigate} notify={notify} lastPublishedReport={lastPublishedReport} />;
  else if (route === "edit-profile") screen = <EditProfileScreen navigate={navigate} notify={notify} />;
  else if (route === "notifications") screen = <NotificationsScreen navigate={navigate} notify={notify} />;
  else if (route === "settings") screen = <SettingsScreen navigate={navigate} notify={notify} />;
  else if (route === "moderation") screen = <ModerationScreen navigate={navigate} notify={notify} reports={moderationReports} complaints={complaints} onDelete={handleModerationDelete} onDismissComplaint={handleDismissComplaint} />;
  else screen = <Home navigate={navigate} myReport={lastPublishedReport} />;

  if (isMobilePreview) {
    return (
      <MobilePreviewContext.Provider value={true}>
        <div className="relative h-screen max-h-[852px] w-[393px] overflow-hidden bg-[#1A1612]">
          {screen}
          {toast && (<div className="pointer-events-none fixed inset-0 z-[100] w-[393px]"><Toast message={toast} /></div>)}
        </div>
      </MobilePreviewContext.Provider>
    );
  }

  return (
    <div className="relative">
      {screen}
      {toast && (<div className="pointer-events-none fixed inset-0 z-[100] mx-auto w-full max-w-[360px]"><Toast message={toast} /></div>)}
    </div>
  );
}