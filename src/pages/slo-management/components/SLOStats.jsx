import React from 'react';
import Icon from '../../../components/AppIcon';

const SLOStats = ({ slos, className = "" }) => {
  const stats = {
    total: slos?.length,
    healthy: slos?.filter(slo => slo?.healthStatus?.toLowerCase() === 'healthy')?.length,
    warning: slos?.filter(slo => slo?.healthStatus?.toLowerCase() === 'warning')?.length,
    critical: slos?.filter(slo => slo?.healthStatus?.toLowerCase() === 'critical')?.length,
    inactive: slos?.filter(slo => slo?.status?.toLowerCase() === 'inactive')?.length
  };

  const statItems = [
    {
      label: 'Total SLOs',
      value: stats?.total,
      icon: 'Target',
      color: 'text-foreground',
      bgColor: 'bg-muted'
    },
    {
      label: 'Healthy',
      value: stats?.healthy,
      icon: 'CheckCircle',
      color: 'text-success',
      bgColor: 'bg-success/10'
    },
    {
      label: 'Warning',
      value: stats?.warning,
      icon: 'AlertTriangle',
      color: 'text-warning',
      bgColor: 'bg-warning/10'
    },
    {
      label: 'Critical',
      value: stats?.critical,
      icon: 'AlertCircle',
      color: 'text-error',
      bgColor: 'bg-error/10'
    },
    {
      label: 'Inactive',
      value: stats?.inactive,
      icon: 'Pause',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted'
    }
  ];

  const getPercentage = (value) => {
    return stats?.total > 0 ? ((value / stats?.total) * 100)?.toFixed(1) : '0';
  };

  return (
    <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-5 gap-3 sm:gap-4 lg:gap-6 ${className}`}>
      {statItems?.map((item) => (
        <div key={item?.label} className="bg-card border border-border rounded-lg p-4 lg:p-6 hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between mb-3">
            <div className={`flex items-center justify-center w-10 h-10 lg:w-12 lg:h-12 rounded-xl ${item?.bgColor}`}>
              <Icon name={item?.icon} size={20} className={item?.color} />
            </div>
            <div className="text-right">
              <span className="text-xs lg:text-sm text-muted-foreground font-medium">
                {getPercentage(item?.value)}%
              </span>
              <div className="w-8 lg:w-10 h-1 bg-muted rounded-full mt-1">
                <div 
                  className={`h-1 rounded-full ${item?.color?.includes('success') ? 'bg-success' : 
                    item?.color?.includes('warning') ? 'bg-warning' : 
                    item?.color?.includes('error') ? 'bg-error' : 'bg-muted-foreground'}`}
                  style={{ width: `${getPercentage(item?.value)}%` }}
                />
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl lg:text-3xl font-bold text-foreground">
              {item?.value}
            </p>
            <p className="text-sm lg:text-base text-muted-foreground font-medium">
              {item?.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SLOStats;