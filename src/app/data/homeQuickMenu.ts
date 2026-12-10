import {
  HandHeart,
  PhoneCall,
  Stethoscope,
  Users,
} from "lucide-react";
import type { QuickMenuItem } from "../components/QuickMenuSection";

export const HOME_QUICK_MENU_ITEMS: (QuickMenuItem & { fallbackHref?: string })[] = [
  {
    title: "조합소개",
    description: "",
    href: "/about",
    icon: Users,
    color: "#45604A",
    lightColor: "#D0F1CB",
  },
  {
    title: "방문진료 신청",
    description: "",
    href: "/services/homecare",
    fallbackHref: "/services",
    icon: Stethoscope,
    color: "#27636A",
    lightColor: "#BDECF2",
  },
  {
    title: "돌봄서비스",
    description: "",
    href: "/services/nursing",
    fallbackHref: "/services",
    icon: HandHeart,
    color: "#98513E",
    lightColor: "#FFD4C8",
  },
  {
    title: "상담 문의",
    description: "",
    href: "/inquiries",
    icon: PhoneCall,
    color: "#77552D",
    lightColor: "#FFE0AA",
  },
];
