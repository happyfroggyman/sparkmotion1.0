import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  parent_name?: string;
  balance: number;
  classes?: string[];
}

interface StudentSelectionPanelProps {
  selectedStudents: Student[];
  onSelectionChange: (students: Student[]) => void;
}

export const StudentSelectionPanel = ({
  selectedStudents,
  onSelectionChange,
}: StudentSelectionPanelProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState<string>("all");

  // Fetch all students with their enrollments
  const { data: students, isLoading } = useQuery({
    queryKey: ["students-for-billing"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: userData } = await supabase
        .from("users")
        .select("gym_id")
        .eq("id", user.id)
        .single();

      if (!userData?.gym_id) throw new Error("No gym found");

      // Get students with their parent info and enrollments
      const { data: studentsData, error } = await supabase
        .from("students")
        .select(`
          id,
          first_name,
          last_name,
          parent_id,
          enrollments (
            class_id,
            classes (
              name
            )
          )
        `)
        .eq("gym_id", userData.gym_id);

      if (error) throw error;

      // Get balances for all parents
      const parentIds = [...new Set(studentsData?.map(s => s.parent_id).filter(Boolean))];
      const { data: balances } = await supabase
        .from("gym_credits_balance")
        .select("user_id, balance")
        .in("user_id", parentIds);

      const balanceMap = new Map(balances?.map(b => [b.user_id, b.balance]) || []);

      return studentsData?.map(student => ({
        id: student.id,
        first_name: student.first_name,
        last_name: student.last_name,
        balance: balanceMap.get(student.parent_id) || 0,
        classes: student.enrollments?.map((e: any) => e.classes?.name).filter(Boolean) || [],
      })) || [];
    },
  });

  // Fetch all classes for filtering
  const { data: classes } = useQuery({
    queryKey: ["classes-for-filter"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: userData } = await supabase
        .from("users")
        .select("gym_id")
        .eq("id", user.id)
        .single();

      const { data, error } = await supabase
        .from("classes")
        .select("id, name")
        .eq("gym_id", userData?.gym_id);

      if (error) throw error;
      return data;
    },
  });

  const filteredStudents = students?.filter(student => {
    const matchesSearch = 
      student.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.last_name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesClass = classFilter === "all" || 
      student.classes?.some(c => c === classFilter);

    return matchesSearch && matchesClass;
  });

  const handleSelectAll = () => {
    if (filteredStudents) {
      onSelectionChange(filteredStudents);
    }
  };

  const handleDeselectAll = () => {
    onSelectionChange([]);
  };

  const handleToggleStudent = (student: Student) => {
    const isSelected = selectedStudents.some(s => s.id === student.id);
    if (isSelected) {
      onSelectionChange(selectedStudents.filter(s => s.id !== student.id));
    } else {
      onSelectionChange([...selectedStudents, student]);
    }
  };

  const handleSelectByClass = (className: string) => {
    const studentsInClass = students?.filter(s => 
      s.classes?.includes(className)
    ) || [];
    onSelectionChange(studentsInClass);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search students..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={classFilter} onValueChange={setClassFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter by class" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {classes?.map((cls) => (
              <SelectItem key={cls.id} value={cls.name}>
                {cls.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSelectAll}
          disabled={!filteredStudents?.length}
        >
          Select All ({filteredStudents?.length || 0})
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDeselectAll}
          disabled={selectedStudents.length === 0}
        >
          Deselect All
        </Button>
      </div>

      {classFilter !== "all" && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => handleSelectByClass(classFilter)}
          className="w-full"
        >
          <Users className="h-4 w-4 mr-2" />
          Select all in {classFilter}
        </Button>
      )}

      <div className="rounded-md border">
        <ScrollArea className="h-[400px]">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">
              Loading students...
            </div>
          ) : filteredStudents && filteredStudents.length > 0 ? (
            <div className="p-2 space-y-2">
              {filteredStudents.map((student) => {
                const isSelected = selectedStudents.some(s => s.id === student.id);
                return (
                  <div
                    key={student.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer hover:bg-accent ${
                      isSelected ? "bg-accent" : ""
                    }`}
                    onClick={() => handleToggleStudent(student)}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleToggleStudent(student)}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">
                        {student.first_name} {student.last_name}
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
                        {student.classes && student.classes.length > 0 && (
                          <>
                            {student.classes.slice(0, 2).map((cls, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {cls}
                              </Badge>
                            ))}
                            {student.classes.length > 2 && (
                              <span className="text-xs">+{student.classes.length - 2} more</span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <div className={`text-sm font-medium ${
                      student.balance < 0 ? "text-destructive" : "text-muted-foreground"
                    }`}>
                      ${student.balance.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              No students found
            </div>
          )}
        </ScrollArea>
      </div>

      <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
        <span className="text-sm font-medium">Selected:</span>
        <span className="text-sm font-bold">{selectedStudents.length} students</span>
      </div>
    </div>
  );
};
