import React from 'react';
import {
  Tag, Utensils, ShoppingBasket, Coffee, Car, Gauge, Receipt, House, ShoppingCart,
  Shirt, Film, Gamepad2, Banknote, Gift, BriefcaseMedical, Dumbbell, GraduationCap,
  Plane, PawPrint, Wifi, Smartphone, CreditCard, Briefcase, Laptop, TrendingUp,
  TrendingDown, KeyRound, Trophy, Heart, Users, Sparkles, BedDouble, Wrench,
  ShieldCheck, FileText, CornerDownLeft, CirclePlus, MoreHorizontal, ChartNoAxesColumn,
  Wallet, Store, Bus, Ship, ArrowRightLeft, Plus, ChevronLeft, ChevronRight, List,
  PieChart, Repeat2, Settings, Home, Circle, Square, CheckSquare, Pencil, Trash2,
  X, Check, CalendarDays, ArrowDown, ArrowUp, HandCoins, CircleDollarSign, Search,
  SlidersHorizontal, RotateCcw, Download, Upload, Moon, Sun, FileDown, FileUp,
  CircleHelp, Ellipsis, UsersRound, Landmark, ReceiptText, CircleGauge, Bell,
  Calculator 
} from 'lucide-react';

const map = {
  'pricetag-outline': Tag, 'fast-food-outline': Utensils, 'basket-outline': ShoppingBasket,
  'cafe-outline': Coffee, 'car-outline': Car, 'speedometer-outline': Gauge,
  'receipt-outline': Receipt, 'home-outline': House, 'cart-outline': ShoppingCart,
  'shirt-outline': Shirt, 'film-outline': Film, 'game-controller-outline': Gamepad2,
  'cash-outline': Banknote, 'gift-outline': Gift, 'medkit-outline': BriefcaseMedical,
  'fitness-outline': Dumbbell, 'school-outline': GraduationCap, 'airplane-outline': Plane,
  'paw-outline': PawPrint, 'wifi-outline': Wifi, 'phone-portrait-outline': Smartphone,
  'card-outline': CreditCard, 'briefcase-outline': Briefcase, 'laptop-outline': Laptop,
  'trending-up-outline': TrendingUp, 'trending-down-outline': TrendingDown,
  'key-outline': KeyRound, 'trophy-outline': Trophy, 'heart-outline': Heart,
  'people-outline': Users, 'sparkles-outline': Sparkles, 'bed-outline': BedDouble,
  'construct-outline': Wrench, 'shield-checkmark-outline': ShieldCheck,
  'document-text-outline': FileText, 'return-down-back-outline': CornerDownLeft,
  'add-circle-outline': CirclePlus, 'ellipsis-horizontal-circle-outline': MoreHorizontal,
  'stats-chart-outline': ChartNoAxesColumn, 'wallet-outline': Wallet, 'restaurant-outline': Store,
  'beer-outline': Utensils, 'gift': Gift, 'ice-cream-outline': Coffee, 'paw': PawPrint,
  'book-outline': GraduationCap, 'musical-notes-outline': Circle, 'barbell-outline': Dumbbell,
  'bicycle-outline': Bus, 'bus-outline': Bus, 'boat-outline': Ship,
  'swap-horizontal': ArrowRightLeft, 'swap-horizontal-outline': ArrowRightLeft, 'add': Plus,
  'chevron-back': ChevronLeft, 'chevron-forward': ChevronRight, 'list': List,
  'list-outline': List, 'pie-chart': PieChart, 'pie-chart-outline': PieChart,
  'repeat': Repeat2, 'repeat-outline': Repeat2, 'people': UsersRound, 'people-outline': UsersRound,
  'settings': Settings, 'settings-outline': Settings, 'home': Home, 'home-outline': House,
  'checkbox': CheckSquare, 'square-outline': Square, 'checkmark': Check, 'close': X,
  'create-outline': Pencil, 'trash-outline': Trash2, 'calendar-outline': CalendarDays,
  'arrow-down': ArrowDown, 'arrow-up': ArrowUp, 'hand-left-outline': HandCoins,
  'cash-outline': CircleDollarSign, 'search': Search, 'options-outline': SlidersHorizontal,
  'refresh': RotateCcw, 'download-outline': Download, 'cloud-upload-outline': Upload,
  'moon-outline': Moon, 'sunny-outline': Sun, 'document-outline': FileDown,
  'reader-outline': ReceiptText, 'help-circle-outline': CircleHelp, 'ellipsis-horizontal': Ellipsis,
  'business-outline': Landmark, 'alert-circle-outline': Bell, 'pulse-outline': CircleGauge,
  'calculator-outline': Calculator 
};

export function Ionicons({ name, size = 24, color = 'currentColor', style, ...props }) {
  const Icon = map[name] || Circle;
  return <Icon width={size} height={size} strokeWidth={2.2} color={color} style={style} {...props} />;
}