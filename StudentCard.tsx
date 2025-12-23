import { CheckCircle, XCircle, Clock, User } from 'lucide-react';
import { Student, AttendanceStatus } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface StudentCardProps {
  student: Student;
  status: AttendanceStatus;
  onStatusChange: (studentId: string, status: AttendanceStatus) => void;
  canEdit: boolean;
  timeMarked?: string;
  onClick?: () => void;
}

export function StudentCard({ student, status, onStatusChange, canEdit, timeMarked, onClick }: StudentCardProps) {
  const statusButtons = [
    { value: 'present' as AttendanceStatus, icon: CheckCircle, label: 'P', className: 'status-present hover:bg-success hover:text-success-foreground' },
    { value: 'absent' as AttendanceStatus, icon: XCircle, label: 'A', className: 'status-absent hover:bg-destructive hover:text-destructive-foreground' },
    { value: 'od' as AttendanceStatus, icon: Clock, label: 'OD', className: 'status-od hover:bg-warning hover:text-warning-foreground' },
  ];

  return (
    <div className={cn(
      'p-4 rounded-xl glass border transition-all duration-300 hover:shadow-lg',
      status === 'present' && 'border-success/30',
      status === 'absent' && 'border-destructive/30',
      status === 'od' && 'border-warning/30'
    )}>
      <div className="flex items-start justify-between gap-4">
        <div 
          className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={onClick}
        >
          <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
            <User className="w-5 h-5 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-sm truncate">{student.name}</h3>
            <p className="text-xs text-muted-foreground font-mono">{student.register_number}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-muted-foreground">{student.department}</span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                {student.hostel_or_dayscolar}
              </span>
            </div>
            {timeMarked && (
              <p className="text-xs text-muted-foreground mt-1 font-mono">
                Marked: {new Date(timeMarked).toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-1 shrink-0">
          {statusButtons.map((btn) => {
            const Icon = btn.icon;
            const isActive = status === btn.value;

            return (
              <Button
                key={btn.value}
                variant="outline"
                size="sm"
                disabled={!canEdit}
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(student.id, btn.value);
                }}
                className={cn(
                  'w-10 h-10 p-0 rounded-xl border transition-all duration-200',
                  isActive && btn.value === 'present' && 'bg-success text-success-foreground border-success',
                  isActive && btn.value === 'absent' && 'bg-destructive text-destructive-foreground border-destructive',
                  isActive && btn.value === 'od' && 'bg-warning text-warning-foreground border-warning',
                  !isActive && btn.className
                )}
              >
                <Icon className="w-4 h-4" />
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
