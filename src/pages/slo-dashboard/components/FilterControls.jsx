import React from 'react';
import Select from '../../../components/ui/Select';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';

const FilterControls = ({ 
  filters, 
  onFilterChange, 
  onRefresh, 
  onReset,
  isLoading = false,
  applicationOptions = []
}) => {
  const teamOptions = [
    { value: 'all', label: 'All Teams' },
    { value: 'platform', label: 'Platform Team' },
    { value: 'backend', label: 'Backend Team' },
    { value: 'frontend', label: 'Frontend Team' },
    { value: 'mobile', label: 'Mobile Team' },
    { value: 'devops', label: 'DevOps Team' }
  ];

  const criticalityOptions = [
    { value: 'all', label: 'All Levels' },
    { value: 'critical', label: 'Critical' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' }
  ];

  const timeRangeOptions = [
    { value: '1h', label: 'Last Hour' },
    { value: '24h', label: 'Last 24 Hours' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 90 Days' }
  ];

  const applicationOptionsWithAll = [
    { value: 'all', label: 'All Applications' },
    ...applicationOptions
  ];

  return (
    <div className="bg-card rounded-lg shadow-elevation-1 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Dashboard Filters</h3>
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            iconName="RotateCcw"
            onClick={onReset}
            disabled={isLoading}
          >
            Reset
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconName="RefreshCw"
            onClick={onRefresh}
            loading={isLoading}
          >
            Refresh
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <Select
          label="Application"
          options={applicationOptionsWithAll}
          value={filters?.application}
          onChange={(value) => onFilterChange('application', value)}
          className="min-w-0"
        />

        <Select
          label="Team"
          options={teamOptions}
          value={filters?.team}
          onChange={(value) => onFilterChange('team', value)}
          className="min-w-0"
        />

        <Select
          label="Criticality"
          options={criticalityOptions}
          value={filters?.criticality}
          onChange={(value) => onFilterChange('criticality', value)}
          className="min-w-0"
        />

        <Select
          label="Time Range"
          options={timeRangeOptions}
          value={filters?.timeRange}
          onChange={(value) => onFilterChange('timeRange', value)}
          className="min-w-0"
        />

        <Input
          label="Search SLOs"
          type="search"
          placeholder="Search by name..."
          value={filters?.search}
          onChange={(e) => onFilterChange('search', e?.target?.value)}
          className="min-w-0"
        />

        <div className="flex items-end">
          <Button
            variant="default"
            size="default"
            iconName="Filter"
            iconPosition="left"
            onClick={() => onFilterChange('apply', true)}
            disabled={isLoading}
            className="w-full"
          >
            Apply Filters
          </Button>
        </div>
      </div>
      {/* Active Filters Display */}
      {(filters?.application !== 'all' || filters?.team !== 'all' || filters?.criticality !== 'all' || filters?.search) && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center space-x-2 text-sm">
            <span className="text-muted-foreground">Active filters:</span>
            <div className="flex flex-wrap gap-2">
              {filters?.application !== 'all' && (
                <span className="inline-flex items-center px-2 py-1 rounded-md bg-primary/10 text-primary text-xs">
                  Application: {applicationOptionsWithAll?.find(opt => opt?.value === filters?.application)?.label}
                  <button
                    onClick={() => onFilterChange('application', 'all')}
                    className="ml-1 hover:text-primary/80"
                  >
                    ×
                  </button>
                </span>
              )}
              {filters?.team !== 'all' && (
                <span className="inline-flex items-center px-2 py-1 rounded-md bg-primary/10 text-primary text-xs">
                  Team: {teamOptions?.find(opt => opt?.value === filters?.team)?.label}
                  <button
                    onClick={() => onFilterChange('team', 'all')}
                    className="ml-1 hover:text-primary/80"
                  >
                    ×
                  </button>
                </span>
              )}
              {filters?.criticality !== 'all' && (
                <span className="inline-flex items-center px-2 py-1 rounded-md bg-primary/10 text-primary text-xs">
                  Criticality: {criticalityOptions?.find(opt => opt?.value === filters?.criticality)?.label}
                  <button
                    onClick={() => onFilterChange('criticality', 'all')}
                    className="ml-1 hover:text-primary/80"
                  >
                    ×
                  </button>
                </span>
              )}
              {filters?.search && (
                <span className="inline-flex items-center px-2 py-1 rounded-md bg-primary/10 text-primary text-xs">
                  Search: "{filters?.search}"
                  <button
                    onClick={() => onFilterChange('search', '')}
                    className="ml-1 hover:text-primary/80"
                  >
                    ×
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FilterControls;