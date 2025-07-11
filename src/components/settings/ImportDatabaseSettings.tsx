
import React, { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface ImportProgress {
  status: 'idle' | 'uploading' | 'processing' | 'completed' | 'error';
  progress: number;
  message: string;
}

export function ImportDatabaseSettings() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourceSystem, setSourceSystem] = useState<string>('');
  const [importProgress, setImportProgress] = useState<ImportProgress>({
    status: 'idle',
    progress: 0,
    message: ''
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.sql')) {
        toast.error('Please select a valid .sql file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleImport = async () => {
    if (!selectedFile || !sourceSystem || !user) {
      toast.error('Please select a file and source system');
      return;
    }

    // Get user's gym_id
    const { data: userData } = await supabase
      .from('users')
      .select('gym_id')
      .eq('id', user.id)
      .single();

    if (!userData?.gym_id) {
      toast.error('Unable to determine gym association');
      return;
    }

    setImportProgress({
      status: 'uploading',
      progress: 0,
      message: 'Preparing import...'
    });

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('sourceSystem', sourceSystem);
      formData.append('gymId', userData.gym_id);

      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(`${supabase.supabaseUrl}/functions/v1/import-sql`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Import failed');
      }

      setImportProgress({
        status: 'completed',
        progress: 100,
        message: `Import completed successfully. Processed ${result.processedRecords} of ${result.totalRecords} records.`
      });

      toast.success('Database import completed successfully!');
      
      // Reset form
      setSelectedFile(null);
      setSourceSystem('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error) {
      console.error('Import error:', error);
      setImportProgress({
        status: 'error',
        progress: 0,
        message: error instanceof Error ? error.message : 'Import failed'
      });
      toast.error('Import failed. Please try again.');
    }
  };

  const resetImport = () => {
    setImportProgress({
      status: 'idle',
      progress: 0,
      message: ''
    });
    setSelectedFile(null);
    setSourceSystem('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Import Database</h3>
        <p className="text-sm text-muted-foreground">
          Import your existing data from iClassPro or JackRabbit systems.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Database Import
          </CardTitle>
          <CardDescription>
            Upload a .sql export file from your previous management system. 
            Supported formats: iClassPro and JackRabbit exports.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {importProgress.status === 'idle' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="source-system">Source System</Label>
                <Select value={sourceSystem} onValueChange={setSourceSystem}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your previous system" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="iClassPro">iClassPro</SelectItem>
                    <SelectItem value="JackRabbit">JackRabbit</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sql-file">SQL Export File</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="sql-file"
                    type="file"
                    accept=".sql"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    className="file:mr-2 file:px-2 file:py-1 file:rounded file:border-0 file:bg-muted file:text-muted-foreground hover:file:bg-muted/80"
                  />
                </div>
                {selectedFile && (
                  <p className="text-sm text-muted-foreground">
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                )}
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Important:</strong> This process will import data into your SparkMotion database. 
                  Make sure to backup your current data before proceeding. Large files may take several minutes to process.
                </AlertDescription>
              </Alert>

              <div className="flex gap-2">
                <Button 
                  onClick={handleImport}
                  disabled={!selectedFile || !sourceSystem}
                  className="flex items-center gap-2"
                >
                  <Upload className="h-4 w-4" />
                  Start Import
                </Button>
              </div>
            </>
          )}

          {(importProgress.status === 'uploading' || importProgress.status === 'processing') && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                <span className="text-sm">{importProgress.message}</span>
              </div>
              <Progress value={importProgress.progress} className="w-full" />
            </div>
          )}

          {importProgress.status === 'completed' && (
            <div className="space-y-4">
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  {importProgress.message}
                </AlertDescription>
              </Alert>
              <Button onClick={resetImport} variant="outline">
                Import Another File
              </Button>
            </div>
          )}

          {importProgress.status === 'error' && (
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {importProgress.message}
                </AlertDescription>
              </Alert>
              <Button onClick={resetImport} variant="outline">
                Try Again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Supported Data Types</CardTitle>
          <CardDescription>
            The following data will be imported and mapped to SparkMotion:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium mb-2">Student Information</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Names and contact details</li>
                <li>• Birth dates and medical info</li>
                <li>• Skill levels and progress</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Parent/Family Data</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Parent contact information</li>
                <li>• Family relationships</li>
                <li>• Account settings</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Classes & Schedules</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Class types and descriptions</li>
                <li>• Schedule information</li>
                <li>• Enrollment history</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">Staff Information</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Staff profiles</li>
                <li>• Role assignments</li>
                <li>• Schedule preferences</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
