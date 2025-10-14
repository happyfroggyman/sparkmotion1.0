import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Send, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface EmailPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportName: string;
  reportData: any;
  scheduleRecipients?: string[];
}

export function EmailPreviewDialog({
  open,
  onOpenChange,
  reportName,
  reportData,
  scheduleRecipients = [],
}: EmailPreviewDialogProps) {
  const [testEmail, setTestEmail] = useState("");
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const handleSendTest = async () => {
    if (!testEmail) {
      toast({
        title: "Email required",
        description: "Please enter a test email address",
        variant: "destructive",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(testEmail)) {
      toast({
        title: "Invalid email",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return;
    }

    setSending(true);
    try {
      const { data: gymData } = await supabase
        .from("users")
        .select("gym_id, gyms(name)")
        .eq("id", (await supabase.auth.getUser()).data.user?.id)
        .single();

      const { data, error } = await supabase.functions.invoke(
        "send-report-email",
        {
          body: {
            reportName,
            reportData,
            recipients: [testEmail],
            gymName: gymData?.gyms?.name || "Your Gym",
          },
        }
      );

      if (error) throw error;

      toast({
        title: "Test email sent",
        description: `Preview email sent to ${testEmail}`,
      });

      setTestEmail("");
    } catch (error) {
      console.error("Error sending test email:", error);
      toast({
        title: "Error",
        description: "Failed to send test email. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Preview
          </DialogTitle>
          <DialogDescription>
            Send a test email to preview how your report will look
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Report Name</Label>
              <p className="text-sm text-muted-foreground mt-1">{reportName}</p>
            </div>

            {scheduleRecipients.length > 0 && (
              <div>
                <Label className="text-sm font-medium">Scheduled Recipients</Label>
                <div className="mt-2 space-y-1">
                  {scheduleRecipients.map((email, index) => (
                    <p key={index} className="text-sm text-muted-foreground">
                      {email}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Label className="text-sm font-medium">Data Summary</Label>
              <div className="text-sm text-muted-foreground mt-1">
                <p>Columns: {reportData?.columns?.length || 0}</p>
                <p>Rows: {reportData?.data?.length || 0}</p>
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <Label htmlFor="test-email">Send Test Email</Label>
            <p className="text-xs text-muted-foreground mb-3">
              Enter an email address to receive a preview of the report email
            </p>
            <div className="flex gap-2">
              <Input
                id="test-email"
                type="email"
                placeholder="test@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !sending) {
                    handleSendTest();
                  }
                }}
              />
              <Button
                onClick={handleSendTest}
                disabled={sending || !testEmail}
              >
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Test
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <p className="text-xs text-muted-foreground">
              <strong>Note:</strong> The test email will use the current report data.
              Scheduled reports will use fresh data when they run automatically.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
