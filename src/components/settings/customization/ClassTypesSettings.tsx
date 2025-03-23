
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Save } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ClassType {
  id: string;
  name: string;
  description: string;
  ageRange: string;
  maxCapacity: number;
  difficulty: string;
  color: string;
}

interface ClassTypesSettingsProps {
  classTypes: ClassType[];
  isLoading: boolean;
  onSave: (classTypes: ClassType[]) => void;
}

export function ClassTypesSettings({
  classTypes: initialClassTypes,
  isLoading,
  onSave,
}: ClassTypesSettingsProps) {
  const [classTypes, setClassTypes] = useState<ClassType[]>(initialClassTypes);
  const [editingClass, setEditingClass] = useState<ClassType | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Generate a unique ID for new class types
  const generateId = () => `class_${Date.now()}`;

  // Handle adding a new class type
  const handleAddClass = () => {
    setIsEditing(true);
    setEditingClass({
      id: generateId(),
      name: "",
      description: "",
      ageRange: "",
      maxCapacity: 15,
      difficulty: "Beginner",
      color: "#9b87f5", // Default to primary purple
    });
  };

  // Handle editing an existing class type
  const handleEditClass = (classType: ClassType) => {
    setIsEditing(true);
    setEditingClass({ ...classType });
  };

  // Handle removing a class type
  const handleRemoveClass = (id: string) => {
    const updatedClassTypes = classTypes.filter((classType) => classType.id !== id);
    setClassTypes(updatedClassTypes);
    onSave(updatedClassTypes);
  };

  // Handle saving the class type being edited
  const handleSaveClass = () => {
    if (!editingClass) return;

    const updatedClassTypes = editingClass.id
      ? classTypes.map((c) => (c.id === editingClass.id ? editingClass : c))
      : [...classTypes, editingClass];

    setClassTypes(updatedClassTypes);
    onSave(updatedClassTypes);
    setIsEditing(false);
    setEditingClass(null);
  };

  // Handle input changes in the form
  const handleInputChange = (field: keyof ClassType, value: string | number) => {
    if (!editingClass) return;
    setEditingClass({ ...editingClass, [field]: value });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h4 className="text-sm font-medium">Class Types</h4>
        <Button onClick={handleAddClass} disabled={isEditing} className="flex items-center gap-1">
          <Plus className="h-4 w-4" />
          Add Class Type
        </Button>
      </div>

      {isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {editingClass?.id ? "Edit Class Type" : "Add Class Type"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium">Name</label>
                <Input
                  id="name"
                  value={editingClass?.name || ""}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Beginner Gymnastics"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="ageRange" className="text-sm font-medium">Age Range</label>
                <Input
                  id="ageRange"
                  value={editingClass?.ageRange || ""}
                  onChange={(e) => handleInputChange("ageRange", e.target.value)}
                  placeholder="5-7 years"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">Description</label>
              <Textarea
                id="description"
                value={editingClass?.description || ""}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="Basic gymnastics skills for beginners..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label htmlFor="maxCapacity" className="text-sm font-medium">Max Capacity</label>
                <Input
                  id="maxCapacity"
                  type="number"
                  value={editingClass?.maxCapacity || ""}
                  onChange={(e) => handleInputChange("maxCapacity", parseInt(e.target.value))}
                  min={1}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="difficulty" className="text-sm font-medium">Difficulty</label>
                <Input
                  id="difficulty"
                  value={editingClass?.difficulty || ""}
                  onChange={(e) => handleInputChange("difficulty", e.target.value)}
                  placeholder="Beginner, Intermediate, Advanced"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="color" className="text-sm font-medium">Color</label>
                <div className="flex items-center gap-2">
                  <Input
                    id="color"
                    type="color"
                    value={editingClass?.color || "#9b87f5"}
                    onChange={(e) => handleInputChange("color", e.target.value)}
                    className="w-16 h-10"
                  />
                  <Input
                    value={editingClass?.color || "#9b87f5"}
                    onChange={(e) => handleInputChange("color", e.target.value)}
                    placeholder="#9b87f5"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setEditingClass(null);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleSaveClass} className="flex items-center gap-1">
                <Save className="h-4 w-4" />
                Save
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Age Range</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Max Capacity</TableHead>
                <TableHead>Color</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classTypes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                    No class types defined. Click "Add Class Type" to create one.
                  </TableCell>
                </TableRow>
              ) : (
                classTypes.map((classType) => (
                  <TableRow key={classType.id}>
                    <TableCell className="font-medium">{classType.name}</TableCell>
                    <TableCell>{classType.ageRange}</TableCell>
                    <TableCell>{classType.difficulty}</TableCell>
                    <TableCell>{classType.maxCapacity}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: classType.color }}
                        />
                        {classType.color}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditClass(classType)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveClass(classType.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
