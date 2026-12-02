import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Award, Globe, Leaf } from 'lucide-react';
import { LoginForm } from '../components/LoginForm';
import { useAuth } from '../hooks/useAuth';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { sessionMessage, clearSessionMessage } = useAuth();

  return (
    <div className="login-wrapper">
      <div className="login-hero-side">
        <div className="login-hero-overlay" />
        <div className="login-hero-content">
          <div className="corp-badge">
            <Leaf size={16} />
            <span>AgroPacayales S.A.C. • Cañete / Ica, Perú</span>
          </div>

          <h1 className="hero-heading">
            Gestión Agrícola Inteligente y Analítica de Precisión
          </h1>

          <p className="hero-subheading">
            Plataforma corporativa de monitoreo agroindustrial, trazabilidad de cultivos de exportación y control de presupuestos en alta disponibilidad.
          </p>

          <div className="hero-features-grid">
            <div className="feature-pill">
              <CheckCircle2 size={16} color="#4ade80" />
              <span>Certificación GlobalG.A.P.</span>
            </div>
            <div className="feature-pill">
              <Award size={16} color="#4ade80" />
              <span>SENASA Export Ready</span>
            </div>
            <div className="feature-pill">
              <Globe size={16} color="#4ade80" />
              <span>Kubernetes K3s Multi-Nodo</span>
            </div>
          </div>
        </div>
      </div>

      <div className="login-form-side">
        <LoginForm
          sessionNotice={sessionMessage}
          onSuccess={() => {
            clearSessionMessage();
            navigate('/home', { replace: true });
          }}
        />
      </div>
    </div>
  );
};
