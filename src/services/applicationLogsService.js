import { supabase } from '../lib/supabase';

const applicationLogsService = {
  // Get all logs with filtering options
  async getAll(filters = {}) {
    const { data: { user } } = await supabase?.auth?.getUser();
    if (!user) throw new Error('Not authenticated');

    let query = supabase?.from('application_logs')?.select(`
        *,
        applications:application_id (
          id,
          name,
          display_name
        )
      `)?.eq('user_id', user?.id)?.order('timestamp', { ascending: false });

    // Apply filters
    if (filters?.applicationId) {
      query = query?.eq('application_id', filters?.applicationId);
    }
    if (filters?.logLevel) {
      query = query?.eq('log_level', filters?.logLevel);
    }
    if (filters?.category) {
      query = query?.eq('category', filters?.category);
    }
    if (filters?.startDate) {
      query = query?.gte('timestamp', filters?.startDate);
    }
    if (filters?.endDate) {
      query = query?.lte('timestamp', filters?.endDate);
    }
    if (filters?.limit) {
      query = query?.limit(filters?.limit);
    }

    const { data, error } = await query;
    if (error) throw error;

    // Convert snake_case to camelCase
    return data?.map(row => ({
      id: row?.id,
      applicationId: row?.application_id,
      userId: row?.user_id,
      timestamp: row?.timestamp,
      logLevel: row?.log_level,
      category: row?.category,
      message: row?.message,
      details: row?.details,
      serviceName: row?.service_name,
      endpoint: row?.endpoint,
      method: row?.method,
      statusCode: row?.status_code,
      responseTimeMs: row?.response_time_ms,
      requestId: row?.request_id,
      sessionId: row?.session_id,
      ipAddress: row?.ip_address,
      userAgent: row?.user_agent,
      errorStack: row?.error_stack,
      metadata: row?.metadata,
      createdAt: row?.created_at,
      updatedAt: row?.updated_at,
      application: row?.applications
    }));
  },

  // Create a new log entry
  async create(logData) {
    const { data: { user } } = await supabase?.auth?.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase?.from('application_logs')?.insert({
        application_id: logData?.applicationId,
        user_id: user?.id,
        timestamp: logData?.timestamp || new Date()?.toISOString(),
        log_level: logData?.logLevel,
        category: logData?.category,
        message: logData?.message,
        details: logData?.details || {},
        service_name: logData?.serviceName,
        endpoint: logData?.endpoint,
        method: logData?.method,
        status_code: logData?.statusCode,
        response_time_ms: logData?.responseTimeMs,
        request_id: logData?.requestId,
        session_id: logData?.sessionId,
        ip_address: logData?.ipAddress,
        user_agent: logData?.userAgent,
        error_stack: logData?.errorStack,
        metadata: logData?.metadata || {}
      })?.select()?.single();

    if (error) throw error;

    // Convert back to camelCase
    return {
      id: data?.id,
      applicationId: data?.application_id,
      userId: data?.user_id,
      timestamp: data?.timestamp,
      logLevel: data?.log_level,
      category: data?.category,
      message: data?.message,
      details: data?.details,
      serviceName: data?.service_name,
      endpoint: data?.endpoint,
      method: data?.method,
      statusCode: data?.status_code,
      responseTimeMs: data?.response_time_ms,
      requestId: data?.request_id,
      sessionId: data?.session_id,
      ipAddress: data?.ip_address,
      userAgent: data?.user_agent,
      errorStack: data?.error_stack,
      metadata: data?.metadata,
      createdAt: data?.created_at,
      updatedAt: data?.updated_at
    };
  },

  // Get SLO metrics for an application
  async getSLOMetrics(applicationId, timeWindow = '1 hour') {
    const { data: { user } } = await supabase?.auth?.getUser();
    if (!user) throw new Error('Not authenticated');

    // Verify user has access to the application
    const { data: app } = await supabase?.from('applications')?.select('id')?.eq('id', applicationId)?.eq('owner_id', user?.id)?.single();

    if (!app) throw new Error('Application not found or no access');

    // Call the SLO calculation functions
    const [successRateResult, errorRateResult, avgResponseTimeResult] = await Promise.all([
      supabase?.rpc('calculate_slo_success_rate', { 
        app_id: applicationId, 
        time_window: timeWindow 
      }),
      supabase?.rpc('calculate_error_rate', { 
        app_id: applicationId, 
        time_window: timeWindow 
      }),
      supabase?.rpc('calculate_avg_response_time', { 
        app_id: applicationId, 
        time_window: timeWindow 
      })
    ]);

    if (successRateResult?.error) throw successRateResult?.error;
    if (errorRateResult?.error) throw errorRateResult?.error;
    if (avgResponseTimeResult?.error) throw avgResponseTimeResult?.error;

    return {
      successRate: parseFloat(successRateResult?.data) || 0,
      errorRate: parseFloat(errorRateResult?.data) || 0,
      avgResponseTime: parseFloat(avgResponseTimeResult?.data) || 0,
      timeWindow: timeWindow
    };
  },

  // Get log statistics
  async getLogStatistics(applicationId, timeWindow = '24 hours') {
    const { data: { user } } = await supabase?.auth?.getUser();
    if (!user) throw new Error('Not authenticated');

    const startTime = new Date();
    startTime?.setHours(startTime?.getHours() - parseInt(timeWindow));

    const { data, error } = await supabase?.from('application_logs')?.select('log_level, category')?.eq('application_id', applicationId)?.eq('user_id', user?.id)?.gte('timestamp', startTime?.toISOString());

    if (error) throw error;

    // Calculate statistics
    const stats = {
      total: data?.length,
      byLevel: {},
      byCategory: {}
    };

    data?.forEach(log => {
      // Count by log level
      stats.byLevel[log.log_level] = (stats?.byLevel?.[log?.log_level] || 0) + 1;
      // Count by category
      stats.byCategory[log.category] = (stats?.byCategory?.[log?.category] || 0) + 1;
    });

    return stats;
  },

  // Delete log entry
  async delete(logId) {
    const { data: { user } } = await supabase?.auth?.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase?.from('application_logs')?.delete()?.eq('id', logId)?.eq('user_id', user?.id);

    if (error) throw error;
    return true;
  },

  // Bulk delete logs by criteria
  async bulkDelete(criteria) {
    const { data: { user } } = await supabase?.auth?.getUser();
    if (!user) throw new Error('Not authenticated');

    let query = supabase?.from('application_logs')?.delete()?.eq('user_id', user?.id);

    if (criteria?.applicationId) {
      query = query?.eq('application_id', criteria?.applicationId);
    }
    if (criteria?.beforeDate) {
      query = query?.lt('timestamp', criteria?.beforeDate);
    }
    if (criteria?.logLevel) {
      query = query?.eq('log_level', criteria?.logLevel);
    }

    const { error } = await query;
    if (error) throw error;
    return true;
  },

  // Add SLO calculation methods using existing database functions
  async calculateSLOSuccessRate(applicationId, timeWindow = '1h') {
    try {
      const { data, error } = await supabase?.rpc('calculate_slo_success_rate', {
        app_id: applicationId,
        time_window: `${timeWindow}::interval`
      });

      if (error) throw error;
      return {
        metric: 'success_rate',
        value: data || 0,
        unit: '%',
        timeWindow,
        calculatedAt: new Date()?.toISOString()
      };
    } catch (error) {
      console.error('Error calculating SLO success rate:', error);
      throw error;
    }
  },

  async calculateSLOErrorRate(applicationId, timeWindow = '1h') {
    try {
      const { data, error } = await supabase?.rpc('calculate_error_rate', {
        app_id: applicationId,
        time_window: `${timeWindow}::interval`
      });

      if (error) throw error;
      return {
        metric: 'error_rate',
        value: data || 0,
        unit: '%',
        timeWindow,
        calculatedAt: new Date()?.toISOString()
      };
    } catch (error) {
      console.error('Error calculating SLO error rate:', error);
      throw error;
    }
  },

  async calculateSLOAvgResponseTime(applicationId, timeWindow = '1h') {
    try {
      const { data, error } = await supabase?.rpc('calculate_avg_response_time', {
        app_id: applicationId,
        time_window: `${timeWindow}::interval`
      });

      if (error) throw error;
      return {
        metric: 'avg_response_time',
        value: data || 0,
        unit: 'ms',
        timeWindow,
        calculatedAt: new Date()?.toISOString()
      };
    } catch (error) {
      console.error('Error calculating SLO average response time:', error);
      throw error;
    }
  },

  async calculateAllSLOMetrics(applicationId, timeWindow = '1h') {
    try {
      const [successRate, errorRate, avgResponseTime] = await Promise.all([
        this.calculateSLOSuccessRate(applicationId, timeWindow),
        this.calculateSLOErrorRate(applicationId, timeWindow),
        this.calculateSLOAvgResponseTime(applicationId, timeWindow)
      ]);

      return {
        applicationId,
        timeWindow,
        calculatedAt: new Date()?.toISOString(),
        metrics: {
          successRate,
          errorRate,
          avgResponseTime
        },
        summary: {
          totalRequests: successRate?.value > 0 ? 'Available in logs' : 'No data',
          healthStatus: this.calculateHealthStatus(successRate?.value, errorRate?.value),
          sloCompliance: this.calculateSLOCompliance(successRate?.value, 95.0) // Default 95% target
        }
      };
    } catch (error) {
      console.error('Error calculating all SLO metrics:', error);
      throw error;
    }
  },

  calculateHealthStatus(successRate, errorRate) {
    if (successRate >= 99.0 && errorRate <= 1.0) return 'excellent';
    if (successRate >= 95.0 && errorRate <= 5.0) return 'good';
    if (successRate >= 90.0 && errorRate <= 10.0) return 'warning';
    return 'critical';
  },

  calculateSLOCompliance(actualValue, targetValue) {
    const compliance = (actualValue / targetValue) * 100;
    return {
      percentage: Math.min(compliance, 100),
      status: actualValue >= targetValue ? 'compliant' : 'breach',
      gap: targetValue - actualValue
    };
  },

  // Enhanced log statistics for SLO insights
  async getSLOInsights(applicationId, timeWindow = '24h') {
    try {
      const { data, error } = await supabase?.from('application_logs')?.select(`
          log_level,
          status_code,
          response_time_ms,
          timestamp,
          endpoint,
          method
        `)?.eq('application_id', applicationId)?.gte('timestamp', new Date(Date.now() - this.parseTimeWindow(timeWindow))?.toISOString())?.order('timestamp', { ascending: false });

      if (error) throw error;

      // Process data for SLO insights
      const insights = this.processSLOInsights(data || []);
      const sloMetrics = await this.calculateAllSLOMetrics(applicationId, timeWindow);

      return {
        ...sloMetrics,
        insights,
        recommendations: this.generateSLORecommendations(insights, sloMetrics?.metrics)
      };
    } catch (error) {
      console.error('Error getting SLO insights:', error);
      throw error;
    }
  },

  processSLOInsights(logs) {
    if (!logs?.length) return null;

    const totalLogs = logs?.length;
    const errorLogs = logs?.filter(log => ['error', 'fatal']?.includes(log?.log_level));
    const successfulRequests = logs?.filter(log => 
      log?.status_code >= 200 && log?.status_code < 300
    );

    const endpointStats = logs?.reduce((acc, log) => {
      if (!log?.endpoint) return acc;
      
      if (!acc?.[log?.endpoint]) {
        acc[log.endpoint] = { total: 0, errors: 0, avgResponseTime: 0, responseTimes: [] };
      }
      
      acc[log.endpoint].total++;
      if (['error', 'fatal']?.includes(log?.log_level)) {
        acc[log.endpoint].errors++;
      }
      if (log?.response_time_ms) {
        acc?.[log?.endpoint]?.responseTimes?.push(log?.response_time_ms);
      }
      
      return acc;
    }, {});

    // Calculate average response times for each endpoint
    Object.keys(endpointStats)?.forEach(endpoint => {
      const times = endpointStats?.[endpoint]?.responseTimes;
      if (times?.length > 0) {
        endpointStats[endpoint].avgResponseTime = 
          times?.reduce((sum, time) => sum + time, 0) / times?.length;
      }
    });

    return {
      totalLogs,
      errorCount: errorLogs?.length,
      successCount: successfulRequests?.length,
      errorRate: (errorLogs?.length / totalLogs) * 100,
      successRate: (successfulRequests?.length / totalLogs) * 100,
      endpointStats,
      timeRange: {
        earliest: logs?.[logs?.length - 1]?.timestamp,
        latest: logs?.[0]?.timestamp
      }
    };
  },

  generateSLORecommendations(insights, metrics) {
    const recommendations = [];

    // Success rate recommendations
    if (metrics?.successRate?.value < 95) {
      recommendations?.push({
        type: 'success_rate',
        severity: 'high',
        message: `Success rate (${metrics?.successRate?.value?.toFixed(2)}%) is below recommended 95%`,
        action: 'Investigate failing endpoints and implement error handling improvements'
      });
    }

    // Error rate recommendations
    if (metrics?.errorRate?.value > 5) {
      recommendations?.push({
        type: 'error_rate',
        severity: 'high',
        message: `Error rate (${metrics?.errorRate?.value?.toFixed(2)}%) exceeds recommended 5%`,
        action: 'Review error logs and implement better error prevention measures'
      });
    }

    // Response time recommendations
    if (metrics?.avgResponseTime?.value > 1000) {
      recommendations?.push({
        type: 'response_time',
        severity: 'medium',
        message: `Average response time (${metrics?.avgResponseTime?.value?.toFixed(0)}ms) is above 1 second`,
        action: 'Optimize slow endpoints and consider caching strategies'
      });
    }

    // Endpoint-specific recommendations
    if (insights?.endpointStats) {
      Object.entries(insights?.endpointStats)?.forEach(([endpoint, stats]) => {
        const endpointErrorRate = (stats?.errors / stats?.total) * 100;
        if (endpointErrorRate > 10) {
          recommendations?.push({
            type: 'endpoint_specific',
            severity: 'medium',
            message: `Endpoint ${endpoint} has high error rate (${endpointErrorRate?.toFixed(1)}%)`,
            action: `Focus on improving reliability for ${endpoint}`
          });
        }
      });
    }

    return recommendations;
  },

  parseTimeWindow(timeWindow) {
    const value = parseInt(timeWindow);
    const unit = timeWindow?.replace(value?.toString(), '');
    
    switch (unit) {
      case 'h': return value * 60 * 60 * 1000;
      case 'd': return value * 24 * 60 * 60 * 1000;
      case 'm': return value * 60 * 1000;
      case 's': return value * 1000;
      default: return 60 * 60 * 1000; // Default 1 hour
    }
  }
};

export default applicationLogsService;