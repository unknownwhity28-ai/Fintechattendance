import { AttendanceStats } from '@/lib/types';
import { CheckCircle, XCircle, Clock, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatsCardsProps {
  stats: AttendanceStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      label: 'Total Students',
      value: stats.total,
      icon: Users,
      className: 'bg-muted/50',
      iconClass: 'text-muted-foreground',
    },
    {
      label: 'Present',
      value: stats.present,
      percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
      icon: CheckCircle,
      className: 'bg-success/10 border-success/30',
      iconClass: 'text-success',
    },
    {
      label: 'Absent',
      value: stats.absent,
      percentage: stats.total > 0 ? Math.round((stats.absent / stats.total) * 100) : 0,
      icon: XCircle,
      className: 'bg-destructive/10 border-destructive/30',
      iconClass: 'text-destructive',
    },
    {
      label: 'On Duty',
      value: stats.od,
      percentage: stats.total > 0 ? Math.round((stats.od / stats.total) * 100) : 0,
      icon: Clock,
      className: 'bg-warning/10 border-warning/30',
      iconClass: 'text-warning',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={cn(
              'p-4 rounded-xl border transition-all duration-300 hover:scale-[1.02]',
              card.className
            )}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">{card.label}</p>
                <p className="text-2xl font-bold font-mono mt-1">{card.value}</p>
                {card.percentage !== undefined && (
                  <p className="text-xs text-muted-foreground mt-1">{card.percentage}%</p>
                )}
              </div>
              <Icon className={cn('w-5 h-5', card.iconClass)} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
