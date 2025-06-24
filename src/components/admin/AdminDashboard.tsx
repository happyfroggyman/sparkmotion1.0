
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Upload, Database, AlertCircle, CheckCircle, Settings, Users, Calendar, BarChart3 } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [sqlFile, setSqlFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState<string>('');
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate('/admin/login');
    }
  }, [user, navigate]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      
      // Validate file type
      if (!file.name.toLowerCase().endsWith('.sql')) {
        toast({ 
          title: "Invalid File", 
          description: "Please select a .SQL file", 
          variant: "destructive" 
        });
        return;
      }
      
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({ 
          title: "File Too Large", 
          description: "Please select a file smaller than 10MB", 
          variant: "destructive" 
        });
        return;
      }
      
      setSqlFile(file);
      setImportStatus('');
    }
  };

  const handleImport = async () => {
    if (!sqlFile) {
      toast({ 
        title: "No File Selected", 
        description: "Please select a .SQL file to import", 
        variant: "destructive" 
      });
      return;
    }

    if (!user?.user_metadata?.gym_id) {
      toast({ 
        title: "Error", 
        description: "Gym ID not found", 
        variant: "destructive" 
      });
      return;
    }

    setIsImporting(true);
    setImportProgress(10);
    setImportStatus('Reading file...');

    try {
      const fileReader = new FileReader();
      
      fileReader.onload = async (e) => {
        const fileContent = e.target?.result as string;
        
        setImportProgress(30);
        setImportStatus('Uploading and processing...');
        
        try {
          const { data, error } = await supabase.functions.invoke('import-sql', {
            body: { 
              sqlContent: fileContent, 
              gymId: user.user_metadata.gym_id 
            },
          });

          setImportProgress(90);

          if (error) {
            console.error('Import error:', error);
            toast({ 
              title: "Import Failed", 
              description: `Failed to import: ${error.message}`, 
              variant: "destructive" 
            });
            setImportStatus('Import failed');
          } else {
            setImportProgress(100);
            setImportStatus('Import completed successfully');
            
            const result = data || {};
            toast({ 
              title: "Import Successful", 
              description: `Database imported successfully. Processed: ${result.processed || 0} records`, 
              variant: "default" 
            });
            
            // Reset form after successful import
            setTimeout(() => {
              setSqlFile(null);
              setImportDialogOpen(false);
              setImportStatus('');
              setImportProgress(0);
            }, 2000);
          }
        } catch (invokeError) {
          console.error('Function invoke error:', invokeError);
          toast({ 
            title: "Import Error", 
            description: "Failed to process the import", 
            variant: "destructive" 
          });
          setImportStatus('Import failed');
        }
        
        setIsImporting(false);
      };

      fileReader.onerror = () => {
        toast({ 
          title: "File Read Error", 
          description: "Failed to read the selected file", 
          variant: "destructive" 
        });
        setIsImporting(false);
        setImportStatus('');
      };

      fileReader.readAsText(sqlFile);
      
    } catch (error) {
      console.error('Import error:', error);
      toast({ 
        title: "Import Error", 
        description: "An unexpected error occurred", 
        variant: "destructive" 
      });
      setIsImporting(false);
      setImportStatus('');
    }
  };

  const resetImportDialog = () => {
    setSqlFile(null);
    setImportStatus('');
    setImportProgress(0);
    setIsImporting(false);
    setImportDialogOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      {/* Header */}
      <header className="border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto flex items-center justify-between p-4">
          <h1 className="text-2xl font-bold gym-gradient-text">Admin Dashboard</h1>
          <Button variant="outline" onClick={() => navigate('/admin/subscribe')}>
            Manage Subscription
          </Button>
        </div>
      </header>

      <div className="container mx-auto p-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Quick Actions Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/dashboard')}
                  className="justify-start"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  View Dashboard
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/students')}
                  className="justify-start"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Manage Students
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/classes')}
                  className="justify-start"
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Manage Classes
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/reports')}
                  className="justify-start"
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  View Reports
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Settings Card with Import Database Feature */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="border rounded-lg p-4">
                <div className="flex items-start gap-4">
                  <Database className="h-8 w-8 text-primary mt-1" />
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-2">Database Management</h3>
                    <p className="text-muted-foreground mb-4">
                      Import your existing data from iClassPro, JackRabbit, or other management systems. 
                      Upload a .SQL export file to migrate your students, classes, and family information.
                    </p>
                    <Button 
                      onClick={() => setImportDialogOpen(true)}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Import Database
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Import Dialog */}
        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Import Database
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-900">Supported Formats</p>
                  <p className="text-blue-700">
                    Upload .SQL files exported from iClassPro, JackRabbit, or similar systems.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Select SQL File
                </label>
                <Input 
                  type="file" 
                  accept=".sql"
                  onChange={handleFileUpload}
                  disabled={isImporting}
                  className="cursor-pointer"
                />
                {sqlFile && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Selected: {sqlFile.name} ({(sqlFile.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>

              {isImporting && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>{importStatus}</span>
                    <span>{importProgress}%</span>
                  </div>
                  <Progress value={importProgress} className="w-full" />
                </div>
              )}

              {importStatus && !isImporting && (
                <div className={`flex items-center gap-2 text-sm ${
                  importStatus.includes('failed') ? 'text-destructive' : 'text-green-600'
                }`}>
                  {importStatus.includes('failed') ? (
                    <AlertCircle className="h-4 w-4" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  {importStatus}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={resetImportDialog}
                disabled={isImporting}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleImport} 
                disabled={!sqlFile || isImporting}
              >
                {isImporting ? 'Importing...' : 'Import'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminDashboard;
