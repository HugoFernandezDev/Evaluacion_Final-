import React from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES: Record<string, string> = {
  '/home': 'Panel Principal',
  '/dashboard': 'Centro de Inteligencia Analítica & Costos',
  '/plots': 'Sectores y Parcelas',
  '/crops': 'Ciclos de Cultivo y Fenología Agronómica',
  '/field-records': 'Fichas Técnicas de Campo',
  '/harvests': 'Registro y Rendimiento de Cosechas',
  '/harvests/new': 'Nueva Cosecha Comercial',
  '/supplies': 'Almacén de Insumos',
  '/activities': 'Labores y Actividades de Campo',
  '/activities/new': 'Nueva Labor de Campo',
  '/assignments': 'Asignación de Personal y Cuadrillas',
  '/assignments/new': 'Nueva Asignación de Personal',
  '/users': 'Gestión de Personal',
};

export const Navbar: React.FC = () => {
  const location = useLocation();
  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Panel Principal';

  return (
    <header className="topbar">
      <div className="topbar-breadcrumbs">
        <span>AgroPacayales</span>
        <span>/</span>
        <span className="active">{pageTitle}</span>
      </div>

      <div className="topbar-actions">
        <div className="cluster-status-pill" title="Clúster K3s de 3 nodos y Bases de Datos">
          <div className="status-dot" />
          <span>K3s • RDS & MongoDB</span>
        </div>
      </div>
    </header>
  );
};
