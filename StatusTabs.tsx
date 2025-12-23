import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { AttendanceStatus, AttendanceStats } from '@/lib/types';
import { cn } from '@/lib/utils';

interface StatusTabsProps {
  stats: AttendanceStats;
  activeTab: AttendanceStatus | null;
  onTabChange: (status: AttendanceStatus | null) => void;
}

export function StatusTabs({ stats, activeTab, onTabChange }: StatusTabsProps) {
  const tabs = [
    {
      status: 'present' as AttendanceStatus,
      label: 'Present',
      count: stats.present,
      icon: CheckCircle,
      className: 'status-present',
      activeClass: 'bg-success text-success-foreground glow-success',
    },
    {
      status: 'absent' as AttendanceStatus,
      label: 'Absent',
      count: stats.absent,
      icon: XCircle,
      className: 'status-absent',
      activeClass: 'bg-destructive text-destructive-foreground glow-danger',
    },
    {
      status: 'od' as AttendanceStatus,
      label: 'OD',
      count: stats.od,
      icon: Clock,
      className: 'status-od',
      activeClass: 'bg-warning text-warning-foreground glow-warning',
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-6 md:left-auto md:bottom-4 md:right-4 md:p-0">
      <div className="flex gap-2 justify-center md:justify-end">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.status;

          return (
            <button
              key={tab.status}
              onClick={() => onTabChange(isActive ? null : tab.status)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-all duration-300',
                'border shadow-lg backdrop-blur-xl',
                isActive ? tab.activeClass : `${tab.className} hover:scale-105`
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="font-mono text-sm font-bold px-2 py-0.5 rounded-md bg-background/20">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
