
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Save } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface Policy {
  id: string;
  name: string;
  description: string;
  content: string;
  type: "cancellation" | "refund" | "attendance" | "behavior" | "safety" | "other";
  isRequired: boolean;
  isActive: boolean;
}

interface PolicySettingsProps {
  policies: Policy[];
  isLoading: boolean;
  onSave: (policies: Policy[]) => void;
}

export function PolicySettings({
  policies: initialPolicies,
  isLoading,
  onSave,
}: PolicySettingsProps) {
  const [policies, setPolicies] = useState<Policy[]>(initialPolicies);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Generate a unique ID for new policies
  const generateId = () => `policy_${Date.now()}`;

  // Handle adding a new policy
  const handleAddPolicy = () => {
    setIsEditing(true);
    setEditingPolicy({
      id: generateId(),
      name: "",
      description: "",
      content: "",
      type: "other",
      isRequired: true,
      isActive: true,
    });
  };

  // Handle editing an existing policy
  const handleEditPolicy = (policy: Policy) => {
    setIsEditing(true);
    setEditingPolicy({ ...policy });
  };

  // Handle removing a policy
  const handleRemovePolicy = (id: string) => {
    const updatedPolicies = policies.filter((policy) => policy.id !== id);
    setPolicies(updatedPolicies);
    onSave(updatedPolicies);
  };

  // Handle saving the policy being edited
  const handleSavePolicy = () => {
    if (!editingPolicy) return;

    const updatedPolicies = editingPolicy.id
      ? policies.map((p) => (p.id === editingPolicy.id ? editingPolicy : p))
      : [...policies, editingPolicy];

    setPolicies(updatedPolicies);
    onSave(updatedPolicies);
    setIsEditing(false);
    setEditingPolicy(null);
  };

  // Handle input changes in the form
  const handleInputChange = (field: keyof Policy, value: string | boolean) => {
    if (!editingPolicy) return;
    setEditingPolicy({ ...editingPolicy, [field]: value });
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
        <h4 className="text-sm font-medium">Policies & Rules</h4>
        <Button onClick={handleAddPolicy} disabled={isEditing} className="flex items-center gap-1">
          <Plus className="h-4 w-4" />
          Add Policy
        </Button>
      </div>

      {isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {editingPolicy?.id ? "Edit Policy" : "Add Policy"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium">Name</label>
                <Input
                  id="name"
                  value={editingPolicy?.name || ""}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Cancellation Policy"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="type" className="text-sm font-medium">Policy Type</label>
                <Select
                  value={editingPolicy?.type}
                  onValueChange={(value) => handleInputChange("type", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cancellation">Cancellation</SelectItem>
                    <SelectItem value="refund">Refund</SelectItem>
                    <SelectItem value="attendance">Attendance</SelectItem>
                    <SelectItem value="behavior">Behavior</SelectItem>
                    <SelectItem value="safety">Safety</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">Brief Description</label>
              <Textarea
                id="description"
                value={editingPolicy?.description || ""}
                onChange={(e) => handleInputChange("description", e.target.value)}
                placeholder="A short summary of the policy..."
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="content" className="text-sm font-medium">Full Policy Content</label>
              <Textarea
                id="content"
                value={editingPolicy?.content || ""}
                onChange={(e) => handleInputChange("content", e.target.value)}
                placeholder="The full text of your policy..."
                rows={8}
              />
            </div>

            <div className="flex flex-col space-y-4 sm:flex-row sm:space-y-0 sm:space-x-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="isRequired"
                  checked={editingPolicy?.isRequired || false}
                  onCheckedChange={(checked) => handleInputChange("isRequired", checked)}
                />
                <Label htmlFor="isRequired">Required for Registration</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={editingPolicy?.isActive || false}
                  onCheckedChange={(checked) => handleInputChange("isActive", checked)}
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setEditingPolicy(null);
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleSavePolicy} className="flex items-center gap-1">
                <Save className="h-4 w-4" />
                Save
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="border rounded-md p-4">
          {policies.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No policies defined. Click "Add Policy" to create one.
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {policies.map((policy) => (
                <AccordionItem key={policy.id} value={policy.id}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex justify-between w-full pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{policy.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs ${
                            policy.isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {policy.isActive ? "Active" : "Inactive"}
                        </span>
                        {policy.isRequired && (
                          <span className="px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-800">
                            Required
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground capitalize">
                        {policy.type}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="pt-2 pb-4 space-y-4">
                      <p className="text-sm text-muted-foreground">{policy.description}</p>
                      <div className="bg-muted/50 p-4 rounded-md text-sm whitespace-pre-line">
                        {policy.content}
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditPolicy(policy)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemovePolicy(policy.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
      )}
    </div>
  );
}
