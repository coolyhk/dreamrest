import React from 'react';
import {
  BarChart3,
  BookOpen,
  Gift,
  Megaphone,
  PackageCheck,
  Settings,
  Sofa,
  Users,
} from 'lucide-react';
import { useGameStore, type ActivePanel } from '../../store/gameStore';

export const BottomActionDock: React.FC = () => {
  const activePanel = useGameStore((st) => st.activePanel);
  const openPanel = useGameStore((st) => st.openPanel);
  const toggleBuildMode = useGameStore((st) => st.toggleBuildMode);
  const lowStockCount = useGameStore((st) => st.snapshot.lowStockCount);
  const soldOutCount = useGameStore((st) => st.snapshot.soldOutCount);
  const activeCampaignCount = useGameStore((st) => st.snapshot.activeCampaigns.length);
  const blindBoxTickets = useGameStore((st) => st.snapshot.blindBoxTickets);

  const items: Array<{
    key: string;
    label: string;
    shortLabel: string;
    hotkey: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
    badge?: number;
    critical?: boolean;
  }> = [
    {
      key: 'menu',
      label: '菜單研發',
      shortLabel: '菜單',
      hotkey: 'M',
      icon: <BookOpen size={18} />,
      active: activePanel === 'menu',
      onClick: () => openPanel('menu' as ActivePanel),
    },
    {
      key: 'inventory',
      label: '食材進貨',
      shortLabel: '進貨',
      hotkey: 'I',
      icon: <PackageCheck size={18} />,
      active: activePanel === 'inventory',
      onClick: () => openPanel('inventory'),
      badge: soldOutCount > 0 ? soldOutCount : lowStockCount > 0 ? lowStockCount : undefined,
      critical: soldOutCount > 0,
    },
    {
      key: 'staff',
      label: '人事裝備',
      shortLabel: '人事',
      hotkey: 'H',
      icon: <Users size={18} />,
      active: activePanel === 'staff',
      onClick: () => openPanel('staff'),
    },
    {
      key: 'build',
      label: '裝潢佈置',
      shortLabel: '裝潢',
      hotkey: 'B',
      icon: <Sofa size={18} />,
      active: false,
      onClick: () => toggleBuildMode(true),
    },
    {
      key: 'workshop',
      label: '盲盒工坊',
      shortLabel: '工坊',
      hotkey: 'W',
      icon: <Gift size={18} />,
      active: activePanel === 'workshop',
      onClick: () => openPanel('workshop'),
      badge: blindBoxTickets > 0 ? blindBoxTickets : undefined,
    },
    {
      key: 'marketing',
      label: '宣傳企劃',
      shortLabel: '宣傳',
      hotkey: 'P',
      icon: <Megaphone size={18} />,
      active: activePanel === 'marketing',
      onClick: () => openPanel('marketing'),
      badge: activeCampaignCount > 0 ? activeCampaignCount : undefined,
    },
    {
      key: 'finance',
      label: '經營報表',
      shortLabel: '報表',
      hotkey: 'F',
      icon: <BarChart3 size={18} />,
      active: activePanel === 'finance',
      onClick: () => openPanel('finance'),
    },
    {
      key: 'settings',
      label: '視覺與設定',
      shortLabel: '設定',
      hotkey: 'G',
      icon: <Settings size={18} />,
      active: activePanel === 'settings',
      onClick: () => openPanel('settings'),
    },
  ];

  return (
    <nav className="bistro-hud-panel action-dock" aria-label="經營功能列">
      {items.map((item) => (
        <button
          key={item.key}
          className={`dock-btn ${item.active ? 'active' : ''}`}
          onClick={item.onClick}
        >
          <span className="dock-hotkey">{item.hotkey}</span>
          {item.badge !== undefined && (
            <span className={`dock-badge ${item.critical ? 'critical' : ''}`}>{item.badge}</span>
          )}
          {item.icon}
          <span className="dock-label dock-label-full">{item.label}</span>
          <span className="dock-label dock-label-short">{item.shortLabel}</span>
        </button>
      ))}
    </nav>
  );
};
