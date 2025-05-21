
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Trash, Plus, Check, X, Edit, Calendar } from "lucide-react";
import { format } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DatePicker } from "@/components/ui/date-picker";
import { Switch } from "@/components/ui/switch";

interface Announcement {
  id: string;
  title: string;
  content: string;
  publish_date: string;
  is_active: boolean;
  created_at: string;
}

export function AnnouncementManager() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [publishDate, setPublishDate] = useState<Date>(new Date());
  const [isActive, setIsActive] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { toast } = useToast();

  // Fetch announcements
  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("publish_date", { ascending: false });
      
      if (error) throw error;
      
      setAnnouncements(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch announcements",
        variant: "destructive",
      });
      console.error("Error fetching announcements:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!title.trim() || !content.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide both a title and content for the announcement",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase.from("announcements").insert({
        title,
        content,
        publish_date: publishDate.toISOString().split('T')[0],
        is_active: isActive,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Announcement created successfully",
      });

      // Reset form and refresh
      resetForm();
      fetchAnnouncements();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to create announcement",
        variant: "destructive",
      });
      console.error("Error creating announcement:", error);
    }
  };

  const handleUpdate = async () => {
    if (!editingId || !title.trim() || !content.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide both a title and content for the announcement",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("announcements")
        .update({
          title,
          content,
          publish_date: publishDate.toISOString().split('T')[0],
          is_active: isActive,
        })
        .eq("id", editingId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Announcement updated successfully",
      });

      // Reset form and refresh
      resetForm();
      fetchAnnouncements();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update announcement",
        variant: "destructive",
      });
      console.error("Error updating announcement:", error);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", deleteId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Announcement deleted successfully",
      });

      // Reset and refresh
      setDeleteId(null);
      fetchAnnouncements();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete announcement",
        variant: "destructive",
      });
      console.error("Error deleting announcement:", error);
    }
  };

  const editAnnouncement = (announcement: Announcement) => {
    setEditingId(announcement.id);
    setTitle(announcement.title);
    setContent(announcement.content);
    setPublishDate(new Date(announcement.publish_date));
    setIsActive(announcement.is_active);
    setShowForm(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setPublishDate(new Date());
    setIsActive(true);
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Announcements</h2>
          <p className="text-muted-foreground">
            Manage announcements for parents and students
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} variant="default">
          {showForm ? (
            <X className="mr-2 h-4 w-4" />
          ) : (
            <Plus className="mr-2 h-4 w-4" />
          )}
          {showForm ? "Cancel" : "New Announcement"}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Announcement" : "New Announcement"}</CardTitle>
            <CardDescription>
              {editingId
                ? "Make changes to the existing announcement"
                : "Create a new announcement for parents"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Announcement title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter the announcement content..."
                rows={5}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Publish Date</Label>
                <DatePicker date={publishDate} setDate={setPublishDate} />
              </div>
              <div className="space-y-2 flex items-end gap-2">
                <Label htmlFor="is-active" className="cursor-pointer">Active Status</Label>
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="is-active"
                    checked={isActive}
                    onCheckedChange={setIsActive}
                  />
                  <span className="text-sm text-muted-foreground">
                    {isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="outline" onClick={resetForm} className="mr-2">
              Cancel
            </Button>
            <Button onClick={editingId ? handleUpdate : handleCreate}>
              {editingId ? "Update" : "Create"} Announcement
            </Button>
          </CardFooter>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : announcements.length === 0 ? (
        <Card className="py-12">
          <div className="flex flex-col items-center justify-center text-center px-4">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No announcements yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first announcement to communicate with parents and students
            </p>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Announcement
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <Card key={announcement.id} className={!announcement.is_active ? "opacity-70" : ""}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{announcement.title}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm text-muted-foreground">
                        Published {format(new Date(announcement.publish_date), "MMM d, yyyy")}
                      </span>
                      {!announcement.is_active && (
                        <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded">
                          Inactive
                        </span>
                      )}
                      {announcement.is_active && new Date(announcement.publish_date) > new Date() && (
                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded">
                          Scheduled
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="icon" variant="outline" onClick={() => editAnnouncement(announcement)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="destructive" onClick={() => setDeleteId(announcement.id)}>
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{announcement.content}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Announcement</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this announcement? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
