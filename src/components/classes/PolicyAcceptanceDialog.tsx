import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, CheckCircle2, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface PolicyAcceptanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policy: {
    id: string;
    title: string;
    accepted_by: Record<string, any>;
  } | null;
  gymId: string;
}

interface GymUser {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  avatar_url?: string;
}

export function PolicyAcceptanceDialog({
  open,
  onOpenChange,
  policy,
  gymId,
}: PolicyAcceptanceDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: users, isLoading } = useQuery({
    queryKey: ["gym-users", gymId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("users")
        .select("id, first_name, last_name, email, role, avatar_url")
        .eq("gym_id", gymId)
        .neq("role", "admin");

      if (error) throw error;
      return data as GymUser[];
    },
    enabled: open && !!gymId,
  });

  if (!policy) return null;

  const acceptedUsers = users?.filter((user) => policy.accepted_by[user.id]) || [];
  const notAcceptedUsers = users?.filter((user) => !policy.accepted_by[user.id]) || [];

  const filterUsers = (userList: GymUser[]) => {
    if (!searchQuery) return userList;
    const query = searchQuery.toLowerCase();
    return userList.filter(
      (user) =>
        user.first_name.toLowerCase().includes(query) ||
        user.last_name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
    );
  };

  const filteredAccepted = filterUsers(acceptedUsers);
  const filteredNotAccepted = filterUsers(notAcceptedUsers);

  const acceptanceRate = users
    ? Math.round((acceptedUsers.length / users.length) * 100)
    : 0;

  const UserCard = ({ user, accepted }: { user: GymUser; accepted: boolean }) => (
    <Card className="hover:bg-muted/50 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={user.avatar_url} alt={`${user.first_name} ${user.last_name}`} />
            <AvatarFallback>
              {user.first_name[0]}
              {user.last_name[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-medium text-sm truncate">
                {user.first_name} {user.last_name}
              </p>
              <Badge variant="outline" className="text-xs">
                {user.role}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground truncate">{user.email}</p>
          </div>
          {accepted ? (
            <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
          ) : (
            <XCircle className="h-5 w-5 text-muted-foreground flex-shrink-0" />
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Policy Acceptance - {policy.title}</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
          <div className="text-center">
            <p className="text-2xl font-bold text-brand-primary">{acceptedUsers.length}</p>
            <p className="text-sm text-muted-foreground">Accepted</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-muted-foreground">{notAcceptedUsers.length}</p>
            <p className="text-sm text-muted-foreground">Not Accepted</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-brand-secondary">{acceptanceRate}%</p>
            <p className="text-sm text-muted-foreground">Acceptance Rate</p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Tabs defaultValue="not-accepted" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="not-accepted">
              Not Accepted ({filteredNotAccepted.length})
            </TabsTrigger>
            <TabsTrigger value="accepted">
              Accepted ({filteredAccepted.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="accepted"
            className="flex-1 overflow-y-auto space-y-2 mt-4"
          >
            {isLoading ? (
              <p className="text-center text-muted-foreground py-8">Loading users...</p>
            ) : filteredAccepted.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {searchQuery ? "No users found matching your search" : "No users have accepted this policy yet"}
              </p>
            ) : (
              filteredAccepted.map((user) => (
                <UserCard key={user.id} user={user} accepted={true} />
              ))
            )}
          </TabsContent>

          <TabsContent
            value="not-accepted"
            className="flex-1 overflow-y-auto space-y-2 mt-4"
          >
            {isLoading ? (
              <p className="text-center text-muted-foreground py-8">Loading users...</p>
            ) : filteredNotAccepted.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                {searchQuery ? "No users found matching your search" : "All users have accepted this policy"}
              </p>
            ) : (
              filteredNotAccepted.map((user) => (
                <UserCard key={user.id} user={user} accepted={false} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
