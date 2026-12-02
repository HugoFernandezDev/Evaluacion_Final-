import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  LayoutDashboard,
  MapPin,
  Sprout,
  ClipboardList,
  ClipboardCheck,
  Truck,
  Package,
  Wrench,
  UserCheck,
  Users,
  LogOut,
} from 'lucide-react';

export interface SidebarProps {
  userDisplayName: string;
  userRoleLabel: string;
  onLogout: () => void;
  canAccess?: (route: string) => boolean;
}

const MENU_ITEMS = [
  { label: 'Panel Principal', route: '/home', icon: <Home size={19} /> },
  { label: 'Mis Labores', route: '/my-tasks', icon: <ClipboardCheck size={19} /> },
  { label: 'Métricas y Costos', route: '/dashboard', icon: <LayoutDashboard size={19} /> },
  { label: 'Sectores y Parcelas', route: '/plots', icon: <MapPin size={19} /> },
  { label: 'Ciclos de Cultivo', route: '/crops', icon: <Sprout size={19} /> },
  { label: 'Fichas de Campo', route: '/field-records', icon: <ClipboardList size={19} /> },
  { label: 'Registro de Cosechas', route: '/harvests', icon: <Truck size={19} /> },
  { label: 'Almacén de Insumos', route: '/supplies', icon: <Package size={19} /> },
  { label: 'Labores de Campo', route: '/activities', icon: <Wrench size={19} /> },
  { label: 'Asignación Personal', route: '/assignments', icon: <UserCheck size={19} /> },
  { label: 'Gestión de Personal', route: '/users', icon: <Users size={19} /> },
];

export const Sidebar: React.FC<SidebarProps> = ({
  userDisplayName,
  userRoleLabel,
  onLogout,
  canAccess = () => true,
}) => {
  return (
    <aside className="sidebar" aria-label="Navegación principal">
      <div className="sidebar-header">
        <div className="logo-placeholder">
          <Sprout size={24} color="#4ade80" />
        </div>
        <div className="header-text">
          <span className="title">{userDisplayName || 'AGROPACAYALES'}</span>
          <span className="subtitle">{userRoleLabel || 'Personal Autorizado'}</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {MENU_ITEMS.filter((item) => canAccess(item.route)).map((item) => (
          <NavLink
            key={item.route}
            to={item.route}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            id={`nav-${item.route.replace('/', '')}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}

        <hr className="nav-divider" />

        <button
          type="button"
          onClick={onLogout}
          className="nav-item logout-item"
          style={{ width: '100%', background: 'transparent', border: 'none', textAlign: 'left' }}
        >
          <span className="nav-icon">
            <LogOut size={19} />
          </span>
          <span className="nav-label">Cerrar sesión</span>
        </button>
      </nav>
    </aside>
  );
};
