// Names that look official (FR-002). Reviewed by the Product Lead. A name is refused only
// when the whole name matches, so a longer name that contains one of these is allowed.
const RESERVED = [
  "Trust Trade",
  "Trust Trade Team",
  "Trust Trade Support",
  "Admin",
  "Admins",
  "Administrator",
  "Administration",
  "Moderator",
  "Moderators",
  "Mod",
  "Support",
  "Support Team",
  "Customer Support",
  "Customer Service",
  "Help Desk",
  "Official",
  "Staff",
  "System",
  "ترست تريد",
  "تراست تريد",
  "فريق ترست تريد",
  "دعم ترست تريد",
  "أدمن",
  "مدير",
  "المدير",
  "مدير الموقع",
  "الإدارة",
  "إدارة",
  "إدارة الموقع",
  "مشرف",
  "المشرف",
  "المشرفون",
  "المشرفين",
  "دعم",
  "الدعم",
  "الدعم الفني",
  "فريق الدعم",
  "خدمة العملاء",
  "رسمي",
  "الرسمي",
  "النظام",
];

/** Ignores letter case, spaces, punctuation, Arabic marks and common letter variants. */
const simplify = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[\p{M}\u0640]/gu, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toLowerCase();

const reserved = new Set(RESERVED.map(simplify));

export const isReservedName = (name: string) => reserved.has(simplify(name));
