
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";

interface AddSkillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddSkill: (skill: { name: string; level: number; milestone: string; description?: string }) => void;
}

export function AddSkillDialog({ open, onOpenChange, onAddSkill }: AddSkillDialogProps) {
  const [skillName, setSkillName] = useState("");
  const [skillDescription, setSkillDescription] = useState("");
  const [skillLevel, setSkillLevel] = useState<number>(5); // Default to mid-level
  const [milestone, setMilestone] = useState("Intermediate");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!skillName.trim()) return;
    
    // Add the new skill
    onAddSkill({
      name: skillName,
      level: skillLevel,
      milestone,
      description: skillDescription
    });
    
    // Reset form and close dialog
    setSkillName("");
    setSkillDescription("");
    setSkillLevel(5);
    setMilestone("Intermediate");
    onOpenChange(false);
  };

  const getMilestoneFromLevel = (level: number): string => {
    if (level >= 8) return "Advanced";
    if (level >= 5) return "Intermediate";
    return "Beginner";
  };

  const handleSkillLevelChange = (value: number[]) => {
    const newLevel = value[0];
    setSkillLevel(newLevel);
    setMilestone(getMilestoneFromLevel(newLevel));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Skill</DialogTitle>
          <DialogDescription>
            Create a new skill to track student progress.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="skill-name">Skill Name</Label>
            <Input 
              id="skill-name" 
              placeholder="Enter skill name" 
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              required
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="skill-description">Description (Optional)</Label>
            <Textarea
              id="skill-description"
              placeholder="Brief description of this skill"
              value={skillDescription}
              onChange={(e) => setSkillDescription(e.target.value)}
              className="resize-none"
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="skill-level">
              Initial Level: {skillLevel}/10
            </Label>
            <Slider
              id="skill-level"
              min={1}
              max={10}
              step={1}
              value={[skillLevel]}
              onValueChange={handleSkillLevelChange}
              className="cursor-pointer"
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="milestone">Milestone</Label>
            <Select value={milestone} onValueChange={setMilestone}>
              <SelectTrigger id="milestone">
                <SelectValue placeholder="Select a milestone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Beginner">Beginner</SelectItem>
                <SelectItem value="Intermediate">Intermediate</SelectItem>
                <SelectItem value="Advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Skill</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
