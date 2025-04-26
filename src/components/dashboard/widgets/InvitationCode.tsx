
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export function InvitationCode({ code = "1ELQJWOF" }) {
  const { toast } = useToast();

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    toast({
      description: "Code copied to clipboard",
    });
  };

  return (
    <Card className="w-full h-full">
      <CardContent className="p-6">
        <h3 className="font-medium mb-2">Staff Invitation Code</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Share this code with your staff members so they can join your gym
        </p>
        <div className="flex items-center justify-between">
          <code className="px-4 py-2 bg-secondary rounded font-mono text-lg">
            {code}
          </code>
          <Button variant="outline" onClick={copyCode}>
            Copy
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
