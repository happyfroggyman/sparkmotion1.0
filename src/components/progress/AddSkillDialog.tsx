
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AddSkillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddSkill: (skill: { name: string; level: number; milestone: string }) => void;
}

export function AddSkillDialog({ open, onOpenChange, onAddSkill }: AddSkillDialogProps) {
  const [skillName, setSkillName] = useState("");
  const [skillLevel, setSkillLevel] = useState<number>(50); // Default to 50%
  const [milestone, setMilestone] = useState("Beginner");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!skillName.trim()) return;
    
    // Add the new skill
    onAddSkill({
      name: skillName,
      level: skillLevel,
      milestone,
    });
    
    // Reset form and close dialog
    setSkillName("");
    setSkillLevel(50);
    setMilestone("Beginner");
    onOpenChange(false);
  };

  const getMilestoneFromLevel = (level: number): string => {
    if (level >= 80) return "Advanced";
    if (level >= 60) return "Intermediate";
    return "Beginner";
  };

  const handleSkillLevelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newLevel = parseInt(e.target.value);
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
            <Label htmlFor="skill-level">
              Proficiency Level: {skillLevel}%
            </Label>
            <Input
              id="skill-level"
              type="range"
              min="0"
              max="100"
              value={skillLevel}
              onChange={handleSkillLevelChange}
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
                <SelectItem value="Expert">Expert</SelectItem>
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
