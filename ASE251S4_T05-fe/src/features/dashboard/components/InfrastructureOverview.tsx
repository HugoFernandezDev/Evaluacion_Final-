import React from 'react';
import { Database, Server } from 'lucide-react';
import { DashboardCard } from './DashboardBlocks';

const CLUSTER_NODES = [
  { name: 'Frontend React + Vite', badge: 'badge-success', port: 'NodePort 30000' },
  { name: 'Backend 1 Transaccional (WebFlux)', badge: 'badge-info', port: 'NodePort 30001' },
  { name: 'Backend 2 Analítico (Flask + Pandas)', badge: 'badge-warning', port: 'NodePort 30002' },
] as const;

export const InfrastructureOverview: React.FC = () => (
  <div className="dashboard-grid dashboard-infrastructure">
    <DashboardCard icon={<Server size={18} className="tone-icon tone-emerald" />} title="Topología del Clúster K3s AWS">
      <div className="infra-list">
        {CLUSTER_NODES.map((node) => (
          <div key={node.name} className="infra-row">
            <span>{node.name}</span>
            <span className={`badge ${node.badge}`}>{node.port}</span>
          </div>
        ))}
      </div>
    </DashboardCard>

    <DashboardCard icon={<Database size={18} className="tone-icon tone-sky" />} title="Persistencia Políglota Integrada">
      <div className="infra-list">
        <div className="infra-row">
          <span>Amazon RDS SQL Server (Transaccional)</span>
          <span className="font-mono text-tone tone-green">agropacayales_db:1433</span>
        </div>
        <div className="infra-row">
          <span>EC2 MongoDB 8.0 (Maestros)</span>
          <span className="font-mono text-tone tone-sky">agropacayales_db:27017</span>
        </div>
        <div className="infra-row">
          <span>Integración Móvil (React Native Expo)</span>
          <span className="badge badge-active">Android y iOS</span>
        </div>
      </div>
    </DashboardCard>
  </div>
);
