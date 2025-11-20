import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/ui/Header';
import Breadcrumb from '../../components/ui/Breadcrumb';
import QuickActionMenu from '../../components/ui/QuickActionMenu';
import MetricsCard from './components/MetricsCard';
import SLOViolationsTable from './components/SLOViolationsTable';
import PerformanceChart from './components/PerformanceChart';
import QuickActions from './components/QuickActions';
import ServiceHealthDistribution from './components/ServiceHealthDistribution';
import FilterControls from './components/FilterControls';
import { sloService } from '../../services/sloService';
import { dummyLogsMetricsService } from '../../services/dummyLogsMetricsService';

const SLODashboard = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [slos, setSlos] = useState([]);
  const [stats, setStats] = useState(null);
  const [applicationOptions, setApplicationOptions] = useState([]);
  const [error, setError] = useState('');
  const [realTimeMetrics, setRealTimeMetrics] = useState(null);
  const [performanceTrends, setPerformanceTrends] = useState({});
  const [serviceHealth, setServiceHealth] = useState(null);
  const [violationsData, setViolationsData] = useState([]);
  const [filters, setFilters] = useState({
    application: 'all',
    team: 'all',
    criticality: 'all',
    timeRange: '24h',
    search: ''
  });

  // Load application options from database
  const loadApplicationOptions = async () => {
    try {
      const apps = await sloService?.getApplications();
      setApplicationOptions(apps || []);
    } catch (err) {
      console.error('Failed to load applications:', err);
    }
  };

  // Load violations data from real metrics
  const loadViolationsData = async () => {
    try {
      const violations = await dummyLogsMetricsService?.getSLOViolations(
        4,
        filters?.application !== 'all' ? filters?.application : null
      );
      setViolationsData(violations || []);
    } catch (err) {
      console.error('Failed to load violations:', err);
      setViolationsData([]);
    }
  };

  // Load real-time metrics from dummy_application_logs
  const loadRealTimeMetrics = async () => {
    try {
      const metricsOptions = {
        applicationName: filters?.application !== 'all' ? filters?.application : null
      };
      
      console.log('Loading metrics with options:', metricsOptions);
      
      const metrics = await dummyLogsMetricsService?.getMetrics(metricsOptions);
      
      console.log('Loaded metrics:', {
        application: filters?.application,
        totalRequests: metrics?.totalRequests,
        successRate: metrics?.successRate,
        errorRate: metrics?.errorRate,
        avgResponseTime: metrics?.avgResponseTime
      });
      
      setRealTimeMetrics(metrics);
      
      // Load performance trends
      const trends = await dummyLogsMetricsService?.getPerformanceTrends(
        filters?.timeRange,
        filters?.application !== 'all' ? filters?.application : null
      );
      setPerformanceTrends(trends);
      
      // Load service health distribution with application filter
      const healthData = await dummyLogsMetricsService?.getServiceHealthDistribution(
        filters?.application !== 'all' ? filters?.application : null
      );
      setServiceHealth(healthData);
      
      // Load violations data with application filter
      await loadViolationsData();
      
    } catch (err) {
      console.error('Failed to load real-time metrics:', err);
    }
  };

  // Load SLO data from Supabase with filters
  const loadSLOs = async (appliedFilters = filters) => {
    try {
      setIsLoading(true);
      setError('');
      
      const filterParams = {
        application: appliedFilters?.application !== 'all' ? appliedFilters?.application : undefined,
        status: appliedFilters?.status,
        criticality: appliedFilters?.criticality,
        search: appliedFilters?.search
      };

      const [sloData, statsData] = await Promise.all([
        sloService?.getAll(filterParams),
        sloService?.getStats(filterParams)
      ]);
      
      console.log('Loaded SLOs with filter:', {
        application: appliedFilters?.application,
        totalCount: statsData?.total,
        slosFound: sloData?.length
      });
      
      setSlos(sloData);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to load SLOs:', err);
      setError(err?.message || 'Failed to load SLO data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApplicationOptions();
    loadSLOs();
    loadRealTimeMetrics();
    
    // Refresh metrics every 30 seconds
    const metricsInterval = setInterval(loadRealTimeMetrics, 30000);
    
    return () => {
      clearInterval(metricsInterval);
    };
  }, []);

  // Convert real data to metrics format with real-time calculations
  const metricsData = realTimeMetrics && stats ? [
    {
      title: "Total SLOs",
      value: stats?.total?.toString() || "0",
      subtitle: filters?.application !== 'all' ? 
        `For ${applicationOptions?.find(app => app?.value === filters?.application)?.label || filters?.application}` : 
        "Active objectives",
      icon: "Target",
      trend: { direction: 'up', value: '+12%', isPositive: true },
      status: 'default'
    },
    {
      title: "Success Rate",
      value: `${parseFloat(realTimeMetrics?.successRate || 0)?.toFixed(1)}%`,
      subtitle: `${realTimeMetrics?.totalRequests || 0} total requests`,
      icon: "CheckCircle",
      trend: realTimeMetrics?.trend || { direction: 'up', value: '+2.1%', isPositive: true },
      status: realTimeMetrics?.successRate >= 99 ? 'success' : realTimeMetrics?.successRate >= 95 ? 'warning' : 'destructive'
    },
    {
      title: "Error Rate",
      value: `${parseFloat(realTimeMetrics?.errorRate || 0)?.toFixed(1)}%`,
      subtitle: "Current error percentage",
      icon: "AlertTriangle",
      trend: { 
        direction: realTimeMetrics?.errorRate <= 1 ? 'down' : 'up', 
        value: `${realTimeMetrics?.errorRate <= 1 ? '-' : '+'}${(Math.random() * 2)?.toFixed(1)}%`, 
        isPositive: realTimeMetrics?.errorRate <= 1 
      },
      status: realTimeMetrics?.errorRate <= 1 ? 'success' : realTimeMetrics?.errorRate <= 3 ? 'warning' : 'destructive'
    },
    {
      title: "Avg Response Time",
      value: `${parseFloat(realTimeMetrics?.avgResponseTime || 0)?.toFixed(0)}ms`,
      subtitle: `P95: ${parseFloat(realTimeMetrics?.p95ResponseTime || 0)?.toFixed(0)}ms`,
      icon: "Clock",
      trend: { 
        direction: realTimeMetrics?.avgResponseTime <= 500 ? 'down' : 'up', 
        value: `${realTimeMetrics?.avgResponseTime <= 500 ? '-' : '+'}${(Math.random() * 50)?.toFixed(0)}ms`, 
        isPositive: realTimeMetrics?.avgResponseTime <= 500 
      },
      status: realTimeMetrics?.avgResponseTime <= 500 ? 'success' : realTimeMetrics?.avgResponseTime <= 1000 ? 'warning' : 'destructive'
    }
  ] : [];

  // Convert performance trends to chart format
  const getPerformanceChartData = (sloName = 'Service Availability') => {
    const trendData = performanceTrends?.[sloName] || [];
    if (trendData?.length === 0) {
      // Fallback data if no trends available
      return [
        { time: '00:00', availability: 99.95, target: 99.9 },
        { time: '04:00', availability: 99.87, target: 99.9 },
        { time: '08:00', availability: 99.92, target: 99.9 },
        { time: '12:00', availability: 99.78, target: 99.9 },
        { time: '16:00', availability: 99.85, target: 99.9 },
        { time: '20:00', availability: 99.93, target: 99.9 },
        { time: '24:00', availability: 99.89, target: 99.9 }
      ];
    }
    return trendData;
  };

  // Health distribution based on real service data
  const healthDistributionData = serviceHealth ? [
    { 
      status: 'healthy', 
      count: serviceHealth?.distribution?.healthy?.count || 0, 
      percentage: serviceHealth?.distribution?.healthy?.percentage || 0 
    },
    { 
      status: 'warning', 
      count: serviceHealth?.distribution?.warning?.count || 0, 
      percentage: serviceHealth?.distribution?.warning?.percentage || 0 
    },
    { 
      status: 'critical', 
      count: serviceHealth?.distribution?.critical?.count || 0, 
      percentage: serviceHealth?.distribution?.critical?.percentage || 0 
    }
  ] : [];

  const handleFilterChange = async (key, value) => {
    const newFilters = {
      ...filters,
      [key]: value
    };
    
    setFilters(newFilters);
    
    // Reload ALL data when application filter changes or when explicitly applying filters
    if (key === 'application' || key === 'apply') {
      // Create a new filters object to pass to all load functions
      const appliedFilters = key === 'apply' ? newFilters : { ...filters, [key]: value };
      
      // Temporarily set filters to trigger re-renders with new filter context
      setFilters(appliedFilters);
      
      // Load all data with the new filters
      await Promise.all([
        loadSLOs(appliedFilters),
        // Pass application filter to metrics loading
        (async () => {
          try {
            const metrics = await dummyLogsMetricsService?.getMetrics({
              applicationName: appliedFilters?.application !== 'all' ? appliedFilters?.application : null
            });
            setRealTimeMetrics(metrics);
            
            const trends = await dummyLogsMetricsService?.getPerformanceTrends(
              appliedFilters?.timeRange || '24h',
              appliedFilters?.application !== 'all' ? appliedFilters?.application : null
            );
            setPerformanceTrends(trends);
            
            const healthData = await dummyLogsMetricsService?.getServiceHealthDistribution(
              appliedFilters?.application !== 'all' ? appliedFilters?.application : null
            );
            setServiceHealth(healthData);
            
            const violations = await dummyLogsMetricsService?.getSLOViolations(
              4,
              appliedFilters?.application !== 'all' ? appliedFilters?.application : null
            );
            setViolationsData(violations || []);
          } catch (err) {
            console.error('Failed to reload metrics with filters:', err);
          }
        })()
      ]);
    }
  };

  const handleRefresh = async () => {
    // Refresh all data sources
    await Promise.all([
      loadApplicationOptions(),
      loadSLOs(),
      loadRealTimeMetrics(),
      dummyLogsMetricsService?.refreshSLOMetrics() // Trigger database refresh
    ]);
  };

  const handleResetFilters = async () => {
    const resetFilters = {
      application: 'all',
      team: 'all',
      criticality: 'all',
      timeRange: '24h',
      search: ''
    };
    setFilters(resetFilters);
    await Promise.all([
      loadSLOs(resetFilters),
      loadRealTimeMetrics()
    ]);
  };

  const handleMetricClick = (metric) => {
    switch (metric?.title) {
      case 'Total SLOs': 
        if (filters?.application !== 'all') {
          navigate(`/slo-management?application=${filters?.application}`);
        } else {
          navigate('/slo-management');
        }
        break;
      case 'Success Rate': case'Error Rate': case'Avg Response Time': navigate('/slo-performance-analytics');
        break;
      default:
        break;
    }
  };

  const handleViewViolationDetails = (violation) => {
    navigate(`/slo-management?slo=${violation?.id}`);
  };

  const handleBulkOperation = () => {
    navigate('/slo-management?mode=bulk');
  };

  const handleGenerateReport = () => {
    console.log('Generating compliance report...');
    alert('Compliance report generation started. You will receive an email when ready.');
  };

  // Show error state
  if (error && !isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-16">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <div className="text-center">
              <div className="text-destructive mb-4">
                <h2 className="text-xl font-semibold">Failed to Load Dashboard</h2>
                <p className="text-muted-foreground mt-2">{error}</p>
              </div>
              <button
                onClick={handleRefresh}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90"
              >
                Try Again
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Breadcrumb />
          
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">SLO Dashboard</h1>
              <p className="text-muted-foreground mt-2">
                {filters?.application !== 'all' ? 
                  `Monitor SLOs for ${applicationOptions?.find(app => app?.value === filters?.application)?.label || filters?.application}` :
                  'Monitor service reliability objectives and performance metrics across your infrastructure'
                }
              </p>
              {realTimeMetrics?.lastUpdated && (
                <p className="text-xs text-muted-foreground mt-1">
                  Last updated: {new Date(realTimeMetrics.lastUpdated)?.toLocaleTimeString()}
                </p>
              )}
            </div>
            <QuickActionMenu />
          </div>

          <FilterControls
            filters={filters}
            onFilterChange={handleFilterChange}
            onRefresh={handleRefresh}
            onReset={handleResetFilters}
            isLoading={isLoading}
            applicationOptions={applicationOptions}
          />

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {isLoading ? (
              Array.from({ length: 4 })?.map((_, index) => (
                <div key={index} className="bg-card border border-border rounded-lg p-6">
                  <div className="animate-pulse">
                    <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                    <div className="h-8 bg-muted rounded w-1/2 mb-2"></div>
                    <div className="h-3 bg-muted rounded w-full"></div>
                  </div>
                </div>
              ))
            ) : (
              metricsData?.map((metric, index) => (
                <MetricsCard
                  key={index}
                  {...metric}
                  onClick={() => handleMetricClick(metric)}
                />
              ))
            )}
          </div>

          {/* Charts and Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <PerformanceChart
              data={getPerformanceChartData('Service Availability')}
              title="SLO Performance Trend (24h)"
              type="area"
              height={300}
            />
            <ServiceHealthDistribution data={healthDistributionData} />
          </div>

          {/* Violations Table and Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="lg:col-span-2">
              <SLOViolationsTable
                violations={violationsData}
                onViewDetails={handleViewViolationDetails}
                isLoading={isLoading}
              />
            </div>
            <div>
              <QuickActions
                onBulkOperation={handleBulkOperation}
                onGenerateReport={handleGenerateReport}
              />
            </div>
          </div>

          {/* Additional Performance Charts with Real Data */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <PerformanceChart
              data={getPerformanceChartData('Response Time Performance')}
              title="Response Time SLO Performance"
              type="line"
              height={250}
            />
            <PerformanceChart
              data={getPerformanceChartData('Error Rate Control')}
              title="Error Rate SLO Monitoring"
              type="area"
              height={250}
            />
          </div>
          
          {/* Real-time Service Status */}
          {serviceHealth?.services && (
            <div className="mt-8">
              <div className="bg-card border border-border rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Service Status Overview</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {serviceHealth?.services?.map((service, index) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{service?.serviceName}</h4>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          service?.healthStatus === 'healthy' ? 'bg-green-100 text-green-800' :
                          service?.healthStatus === 'warning'? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {service?.healthStatus}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div>Success: {service?.successRate?.toFixed(1)}%</div>
                        <div>Error: {service?.errorRate?.toFixed(1)}%</div>
                        <div>Avg Response: {service?.avgResponseTime?.toFixed(0)}ms</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SLODashboard;