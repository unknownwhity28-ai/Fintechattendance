import { useEffect, useState, useMemo, useCallback } from 'react';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Header } from '@/components/layout/Header';
import { StatusTabs } from '@/components/layout/StatusTabs';
import { DatePicker } from '@/components/dashboard/DatePicker';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { AttendanceList } from '@/components/dashboard/AttendanceList';
import { SpreadsheetView } from '@/components/dashboard/SpreadsheetView';
import { StudentAnalyticsModal } from '@/components/dashboard/StudentAnalyticsModal';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';
import { Student, Attendance, AttendanceStatus, AttendanceStats } from '@/lib/types';
import { toast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LayoutDashboard, BarChart3, Loader2, Table, LayoutGrid } from 'lucide-react';

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [trendData, setTrendData] = useState<{ date: string; present: number; absent: number; od: number }[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeStatusFilter, setActiveStatusFilter] = useState<AttendanceStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'cards' | 'spreadsheet'>('cards');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showStudentModal, setShowStudentModal] = useState(false);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const canEdit = useMemo(() => {
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    return isAdmin || selected.getTime() === today.getTime();
  }, [selectedDate, isAdmin]);

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [selectedDate]);

  useEffect(() => {
    fetchTrendData();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel('attendance-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance',
        },
        () => {
          fetchAttendance();
          fetchTrendData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedDate]);

  const fetchStudents = async () => {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('name');

    if (error) {
      toast({ title: 'Error', description: 'Failed to fetch students', variant: 'destructive' });
    } else {
      setStudents(data || []);
    }
    setIsLoading(false);
  };

  const fetchAttendance = async () => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('date', dateStr);

    if (error) {
      toast({ title: 'Error', description: 'Failed to fetch attendance', variant: 'destructive' });
    } else {
      setAttendance(data || []);
    }
  };

  const fetchTrendData = async () => {
    const { data, error } = await supabase
      .from('attendance')
      .select('date, status')
      .order('date', { ascending: true });

    if (error) return;

    const grouped = (data || []).reduce((acc, curr) => {
      if (!acc[curr.date]) {
        acc[curr.date] = { present: 0, absent: 0, od: 0 };
      }
      acc[curr.date][curr.status]++;
      return acc;
    }, {} as Record<string, { present: number; absent: number; od: number }>);

    const trend = Object.entries(grouped).map(([date, counts]) => ({
      date: format(new Date(date), 'MMM dd'),
      ...counts,
    }));

    setTrendData(trend);
  };

  const handleStatusChange = async (studentId: string, status: AttendanceStatus) => {
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const existing = attendance.find((a) => a.student_id === studentId);

    if (existing) {
      const { error } = await supabase
        .from('attendance')
        .update({ status, time_marked: new Date().toISOString(), marked_by: user?.id })
        .eq('id', existing.id);

      if (error) {
        toast({ title: 'Error', description: 'Failed to update attendance', variant: 'destructive' });
      }
    } else {
      const { error } = await supabase.from('attendance').insert({
        student_id: studentId,
        date: dateStr,
        status,
        marked_by: user?.id,
      });

      if (error) {
        toast({ title: 'Error', description: 'Failed to mark attendance', variant: 'destructive' });
      }
    }

    fetchAttendance();
  };

  const handleStudentClick = (student: Student) => {
    setSelectedStudent(student);
    setShowStudentModal(true);
  };

  const handleDownload = useCallback(async () => {
    // Fetch all attendance records for all students
    const { data: allAttendance, error } = await supabase
      .from('attendance')
      .select('*')
      .order('date', { ascending: true });

    if (error) {
      toast({ title: 'Error', description: 'Failed to fetch attendance data', variant: 'destructive' });
      return;
    }

    // Get unique dates
    const dates = [...new Set(allAttendance?.map(a => a.date) || [])].sort();
    
    // Create attendance map: student_id -> date -> status
    const attendanceByStudentDate = new Map<string, Map<string, string>>();
    allAttendance?.forEach((a) => {
      if (!attendanceByStudentDate.has(a.student_id)) {
        attendanceByStudentDate.set(a.student_id, new Map());
      }
      attendanceByStudentDate.get(a.student_id)!.set(a.date, a.status);
    });

    // Calculate totals for each student
    const headers = ['S.No', 'Register Number', 'Name', 'Department', 'Type', ...dates.map(d => format(new Date(d), 'dd/MM')), 'Total Present', 'Total Absent', 'Total OD', 'Attendance %'];
    
    const rows = students.map((student, index) => {
      const studentAttendance = attendanceByStudentDate.get(student.id) || new Map();
      let present = 0, absent = 0, od = 0;
      
      const dailyStatuses = dates.map(date => {
        const status = studentAttendance.get(date) || 'A';
        const shortStatus = status === 'present' ? 'P' : status === 'od' ? 'OD' : 'A';
        if (status === 'present') present++;
        else if (status === 'od') od++;
        else absent++;
        return shortStatus;
      });

      const total = dates.length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      return [
        index + 1,
        student.register_number,
        `"${student.name}"`,
        student.department,
        student.hostel_or_dayscolar,
        ...dailyStatuses,
        present,
        absent,
        od,
        `${percentage}%`,
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-full-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: 'Downloaded', description: 'Complete attendance report downloaded successfully' });
  }, [students]);

  // Stats calculation - default absent for unmarked students
  const stats: AttendanceStats = useMemo(() => {
    const attendanceMap = new Map<string, Attendance>();
    attendance.forEach((a) => attendanceMap.set(a.student_id, a));

    let present = 0;
    let absent = 0;
    let od = 0;

    students.forEach((student) => {
      const att = attendanceMap.get(student.id);
      const status = att?.status || 'absent';
      if (status === 'present') present++;
      else if (status === 'absent') absent++;
      else if (status === 'od') od++;
    });

    return { total: students.length, present, absent, od };
  }, [students, attendance]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 pt-24 pb-32">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Attendance Dashboard</h2>
              <p className="text-muted-foreground">
                {format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </p>
            </div>
            <DatePicker date={selectedDate} onDateChange={setSelectedDate} isAdmin={isAdmin} />
          </div>

          <StatsCards stats={stats} />

          <Tabs defaultValue="attendance" className="w-full">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <TabsList>
                <TabsTrigger value="attendance" className="gap-2">
                  <LayoutDashboard className="w-4 h-4" />
                  Attendance
                </TabsTrigger>
                <TabsTrigger value="analytics" className="gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Analytics
                </TabsTrigger>
              </TabsList>

              <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                <button
                  onClick={() => setViewMode('cards')}
                  className={`p-2 rounded-md transition-colors ${viewMode === 'cards' ? 'bg-background shadow-sm' : 'hover:bg-background/50'}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('spreadsheet')}
                  className={`p-2 rounded-md transition-colors ${viewMode === 'spreadsheet' ? 'bg-background shadow-sm' : 'hover:bg-background/50'}`}
                >
                  <Table className="w-4 h-4" />
                </button>
              </div>
            </div>

            <TabsContent value="attendance" className="mt-6">
              {viewMode === 'cards' ? (
                <AttendanceList
                  students={students}
                  attendance={attendance}
                  onStatusChange={handleStatusChange}
                  canEdit={canEdit}
                  filterStatus={activeStatusFilter}
                  onStudentClick={handleStudentClick}
                />
              ) : (
                <SpreadsheetView
                  students={students}
                  attendance={attendance}
                  onStatusChange={handleStatusChange}
                  canEdit={canEdit}
                  selectedDate={selectedDate}
                  onDownload={handleDownload}
                />
              )}
            </TabsContent>

            <TabsContent value="analytics" className="mt-6">
              <AnalyticsCharts stats={stats} trendData={trendData} />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <StatusTabs stats={stats} activeTab={activeStatusFilter} onTabChange={setActiveStatusFilter} />

      <StudentAnalyticsModal
        student={selectedStudent}
        open={showStudentModal}
        onOpenChange={setShowStudentModal}
      />
    </div>
  );
}
