import { ReactNode, useState } from 'react';

export type Page = 'catalog' | 'specification' | 'loan-packages' | 'product-types' | 'appraisal-rates';

interface Props {
  children: ReactNode;
  activePage: Page;
  onNavigate: (page: Page) => void;
}

// Palawan Pawnshop brand colors
const C = {
  sidebarBg:    '#004d24',   // deep green sidebar
  sidebarBorder:'rgba(255,255,255,0.08)',
  gold:         '#FFC808',   // brand yellow
  goldDark:     '#e6b400',
  goldActive:   'rgba(255,200,8,0.15)',
  greenMed:     '#007948',
  greenLight:   '#e8f5ee',
  red:          '#E92728',
  pageBg:       '#f4f6f4',
};

function Icon({ d, className = 'w-4 h-4' }: { d: string; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={d} />
    </svg>
  );
}

const MAIN_NAV = [
  { label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { label: 'All Pawns', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { label: 'Approvals', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
];

const CONFIG_NAV: { label: string; icon: string; page?: Page }[] = [
  { label: 'Loan Package',    icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', page: 'loan-packages' as Page },
  { label: 'Product Types',   icon: 'M19 11H7m12 0l-4-4m4 4l-4 4M3 12a9 9 0 1118 0 9 9 0 01-18 0z', page: 'product-types' as Page },
  { label: 'Appraisal Rates', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z', page: 'appraisal-rates' as Page },
  { label: 'Discount',        icon: 'M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z' },
];

const COLLATERAL_ITEMS: { label: string; page: Page }[] = [
  { label: 'Manage Catalog',       page: 'catalog' },
  { label: 'Manage Specification', page: 'specification' },
];

function NavBtn({ label, icon, active, onClick }: { label: string; icon: string; active?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-left transition-colors"
      style={active
        ? { color: C.gold, background: C.goldActive, fontWeight: 600 }
        : { color: 'rgba(255,255,255,0.65)' }}
      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.95)'; }}
      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.65)'; }}>
      <Icon d={icon} className="w-3.5 h-3.5 flex-shrink-0" />
      {label}
    </button>
  );
}

export default function Layout({ children, activePage, onNavigate }: Props) {
  const [collateralOpen, setCollateralOpen] = useState(true);
  const isCollateralActive = COLLATERAL_ITEMS.some(i => i.page === activePage);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: C.pageBg }}>
      {/* ── Sidebar ── */}
      <aside className="w-56 flex flex-col flex-shrink-0" style={{ background: C.sidebarBg }}>

        {/* Logo */}
        <div className="px-5 py-4 border-b" style={{ borderColor: C.sidebarBorder }}>
          <div className="flex items-center gap-2">
            {/* Palawan P logo mark */}
            <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm flex-shrink-0"
              style={{ background: C.gold, color: C.sidebarBg }}>P</div>
            <div>
              <div className="text-xs font-bold leading-tight text-white">PALAWAN</div>
              <div className="text-xs font-bold leading-tight" style={{ color: C.gold }}>PAWNSHOP</div>
            </div>
          </div>
          <div className="text-xs mt-1.5 font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>Admin System</div>
        </div>

        {/* User */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b" style={{ borderColor: C.sidebarBorder }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: C.greenMed }}>A</div>
          <div>
            <div className="text-xs font-semibold text-white">Admin User</div>
            <div className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Super Admin</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 space-y-0.5">
          <div className="px-4 pb-1 pt-1">
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: C.gold, opacity: 0.7 }}>Main</span>
          </div>
          {MAIN_NAV.map(item => <NavBtn key={item.label} label={item.label} icon={item.icon} />)}

          <div className="px-4 pb-1 pt-4">
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: C.gold, opacity: 0.7 }}>Configuration</span>
          </div>
          {CONFIG_NAV.map(item => (
            <NavBtn key={item.label} label={item.label} icon={item.icon}
              active={(item as {page?: Page}).page === activePage}
              onClick={() => item.page && onNavigate(item.page as Page)} />
          ))}

          {/* Collateral group */}
          <button onClick={() => setCollateralOpen(o => !o)}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-left transition-colors"
            style={isCollateralActive ? { color: C.gold, background: C.goldActive, fontWeight: 600 } : { color: 'rgba(255,255,255,0.65)' }}>
            <Icon d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="flex-1">Collateral</span>
            <svg className={`w-3 h-3 transition-transform ${collateralOpen ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          {collateralOpen && COLLATERAL_ITEMS.map(item => (
            <button key={item.page} onClick={() => onNavigate(item.page)}
              className="w-full flex items-center gap-2 pl-10 pr-4 py-1.5 text-xs text-left transition-colors"
              style={activePage === item.page ? { color: C.gold, background: C.goldActive, fontWeight: 600 } : { color: 'rgba(255,255,255,0.5)' }}
              onMouseEnter={e => { if (activePage !== item.page) (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.85)'; }}
              onMouseLeave={e => { if (activePage !== item.page) (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.5)'; }}>
              <span className="w-1 h-1 rounded-full flex-shrink-0"
                style={{ background: activePage === item.page ? C.gold : 'rgba(255,255,255,0.3)' }} />
              {item.label}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-4 py-3 border-t" style={{ borderColor: C.sidebarBorder }}>
          <button className="flex items-center gap-2 text-xs transition-colors" style={{ color: 'rgba(255,255,255,0.4)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.75)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}>
            <Icon d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
          <button className="text-gray-400 hover:text-gray-600">
            <Icon d="M4 6h16M4 12h16M4 18h16" className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <button className="text-gray-400 hover:text-gray-600">
              <Icon d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" className="w-5 h-5" />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-hidden flex flex-col">{children}</main>
      </div>
    </div>
  );
}
